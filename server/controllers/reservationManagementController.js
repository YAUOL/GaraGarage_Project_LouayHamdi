import reservationModel from "../models/reservation.js";
import garageModel from "../models/garage.js";
import mechanicModel from "../models/mechanic.js";
import { clerkClient } from "@clerk/clerk-sdk-node";
import Notification from "../models/notification.js";
import {
  notifyMechanicAssigned,
  notifyUserReservationCompleted,
} from "./notificationController.js";

const listgaragereservations = async (req, res) => {
  try {
    const { garageId } = req.body;
    const clerkUserId = req.user?.id;

    if (!garageId) {
      return res.status(400).json({
        success: false,
        message: "Garage ID is required",
      });
    }

    const garage = await garageModel.findOne({
      _id: garageId,
      Ownedby: clerkUserId,
    });

    if (!garage) {
      return res.status(403).json({
        success: false,
        message: "You don't own this garage or garage doesn't exist",
      });
    }

    const allreservations = await reservationModel
      .find({
        garageId: garageId,
      })
      .populate("userId", "name email phone")
      .populate("serviceId", "name price duration")
      .populate("carId", "model brand year licensePlate")
      .populate("mechanicId", "name email") // ← FIXED
      .sort({ reservationDate: 1 });

    res.status(200).json({
      success: true,
      reservations: allreservations,
      count: allreservations.length,
    });
  } catch (error) {
    console.error("Error fetching garage reservations:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getAllReservations = async (req, res) => {
  try {
    const clerkUserId = req.user?.id;
    const { garageId } = req.query; // Get garageId from query params

    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: no user found",
      });
    }

    const garages = await garageModel.find({ Ownedby: clerkUserId });

    if (!garages.length) {
      return res.status(200).json({
        success: true,
        reservations: [],
        message: "This owner has no garages",
      });
    }

    // If garageId is provided, filter by that specific garage
    let garageIds;
    if (garageId) {
      // Verify the garage belongs to the user
      const selectedGarage = garages.find((g) => g._id.toString() === garageId);
      if (!selectedGarage) {
        return res.status(403).json({
          success: false,
          message: "You don't own this garage",
        });
      }
      garageIds = [selectedGarage._id];
    } else {
      // If no specific garage selected, show all
      garageIds = garages.map((g) => g._id);
    }

    const mechanics = await mechanicModel
      .find({
        ownedBy: clerkUserId,
        garageId: garageIds[0] || { $exists: true },
      })
      .select("name _id garageId");

    const reservations = await reservationModel
      .find({ garageId: { $in: garageIds } })
      .populate("garageId")
      .populate("serviceId")
      .populate("carId")
      .populate("mechanicId", "name email")
      .lean();

    const enrichedReservations = await Promise.all(
      reservations.map(async (r) => {
        try {
          const user = await clerkClient.users.getUser(r.userId);

          return {
            ...r,
            customerName: `${user.firstName || ""} ${user.lastName || ""
              }`.trim(),
            customerEmail: user.emailAddresses?.[0]?.emailAddress || "",
          };
        } catch (err) {
          console.error("Failed fetching Clerk user:", err);
          return { ...r, customerName: "Unknown Customer" };
        }
      })
    );

    return res.status(200).json({
      success: true,
      totalReservations: enrichedReservations.length,
      reservations: enrichedReservations,
      count: enrichedReservations.length,
      mechanics,
    });
  } catch (err) {
    console.error("Error fetching reservations:", err);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching reservations",
      error: err.message,
    });
  }
};

const getAllClients = async (req, res) => {
  try {
    const clerkUserId = req.user?.id;

    // Get all garages owned by this owner
    const garages = await garageModel.find({ Ownedby: clerkUserId });

    if (!garages.length) {
      return res.status(200).json({
        success: true,
        clients: [],
        message: "No garages found for this user",
      });
    }

    const garageIds = garages.map((g) => g._id);

    // Get ALL reservations for these garages
    const reservations = await reservationModel.find({
      garageId: { $in: garageIds },
    });

    if (!reservations.length) {
      return res.status(200).json({
        success: true,
        clients: [],
        message: "No clients found",
      });
    }

    // Group reservation count, phone, and total spending per user
    const clientMap = {};
    reservations.forEach((r) => {
      const uid = r.userId.toString();
      if (!clientMap[uid]) {
        clientMap[uid] = {
          count: 0,
          phone: r.tel || "", // Get phone from reservation
          totalSpent: 0,
        };
      }
      clientMap[uid].count++;
      // Update phone if found in latest reservation
      if (r.tel && !clientMap[uid].phone) {
        clientMap[uid].phone = r.tel;
      }
      // Add to total spending if reservation is completed and has a price
      if (r.status?.toLowerCase() === "completed" && r.totalPrice) {
        clientMap[uid].totalSpent += r.totalPrice;
      }
    });

    // Get unique userIds
    const uniqueUserIds = Object.keys(clientMap);

    // Fetch client details from Clerk
    const clients = await Promise.all(
      uniqueUserIds.map(async (userId) => {
        try {
          const user = await clerkClient.users.getUser(userId);

          // Get phone from phoneNumbers, metadata, or from reservations
          let phone = clientMap[userId].phone;
          if (!phone && user.phoneNumbers && user.phoneNumbers.length > 0) {
            phone = user.phoneNumbers[0].phoneNumber || "";
          }

          // Try to get from unsafeMetadata or publicMetadata if not already found
          if (!phone && user.unsafeMetadata?.phone) {
            phone = user.unsafeMetadata.phone;
          }
          if (!phone && user.publicMetadata?.phone) {
            phone = user.publicMetadata.phone;
          }

          return {
            userId,
            name: `${user.firstName || ""} ${user.lastName || ""}`.trim(),
            email: user.emailAddresses?.[0]?.emailAddress || "",
            phone: phone || "",
            totalReservations: clientMap[userId].count,
            totalSpent: clientMap[userId].totalSpent || 0,
          };
        } catch (error) {
          console.log("Failed fetching clerk user:", error);
          return {
            userId,
            name: "Unknown",
            email: "",
            phone: clientMap[userId].phone || "",
            totalReservations: clientMap[userId].count,
            totalSpent: clientMap[userId].totalSpent || 0,
          };
        }
      })
    );

    return res.status(200).json({
      success: true,
      count: clients.length,
      clients,
    });
  } catch (error) {
    console.error("Error fetching clients:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
const updateReservation = async (req, res) => {
  try {
    const { reservationId, mechanicId, status, totalPrice } = req.body;
    const clerkUserId = req.user?.id;

    if (!reservationId) {
      return res.status(400).json({
        success: false,
        message: "Reservation ID is required",
      });
    }

    const reservation = await reservationModel.findById(reservationId);
    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: "Reservation not found",
      });
    }

    // Permission check
    const garage = await garageModel.findOne({
      _id: reservation.garageId,
      Ownedby: clerkUserId,
    });

    if (!garage) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to update this reservation",
      });
    }

    const updateData = {};
    const io = req.app.get("io");

    const oldStatus = reservation.status?.toLowerCase();
    const newStatus = status ? status.toLowerCase() : oldStatus;
    const mechanicChanged =
      mechanicId && mechanicId !== reservation.mechanicId?.toString();

    /* ==========================================================
       1. MECHANIC CHANGE
    ========================================================== */
    if (mechanicChanged) {
      const mechanic = await mechanicModel.findOne({
        _id: mechanicId,
        ownedBy: clerkUserId,
      });

      if (!mechanic) {
        return res.status(403).json({
          success: false,
          message: "Mechanic not found or doesn't belong to you",
        });
      }

      updateData.mechanicId = mechanicId;

      // Increment new mechanic
      await mechanicModel.findByIdAndUpdate(mechanicId, {
        $inc: { tasksAssigned: 1 },
      });

      // Decrement old mechanic
      if (reservation.mechanicId) {
        await mechanicModel.findByIdAndUpdate(reservation.mechanicId, {
          $inc: { tasksAssigned: -1 },
        });
      }

      // Notify new mechanic
      if (io) {
        try {
          const r = await reservationModel
            .findById(reservationId)
            .populate("serviceId", "name")
            .populate("carId", "brand model year")
            .lean();

          let userName = "Customer";
          try {
            const user = await clerkClient.users.getUser(reservation.userId);
            userName =
              user.firstName ||
              user.emailAddresses[0]?.emailAddress ||
              "Customer";
          } catch (err) {
            console.error("Clerk user fetch error:", err);
          }

          const carDetails = r.carId
            ? `${r.carId.brand} ${r.carId.model} (${r.carId.year})`
            : "vehicle";

          const serviceName = r.serviceId?.name || "service";

          await notifyMechanicAssigned(
            mechanicId.toString(),
            userName,
            carDetails,
            serviceName,
            reservationId,
            io,
            clerkUserId
          );
        } catch (err) {
          console.error("Mechanic notify error:", err);
        }
      }
    }

    /* ==========================================================
       2. STATUS UPDATE (BEFORE PRICE)
    ========================================================== */
    if (status) {
      const statusChanged = newStatus !== oldStatus;
      const assigned = mechanicId || reservation.mechanicId;

      if (newStatus === "completed" && !assigned) {
        return res.status(400).json({
          success: false,
          message: "Assign a mechanic before marking as completed",
        });
      }

      if (statusChanged) {
        // Mark as completed
        if (newStatus === "completed") {
          const mech = await mechanicModel.findById(assigned);
          if (mech) {
            await mechanicModel.findByIdAndUpdate(assigned, {
              $inc: { tasksAssigned: -1, tasksCompleted: 1 },
            });
          }

          // Notify user of completion
          if (io) {
            try {
              const r = await reservationModel
                .findById(reservationId)
                .populate("serviceId", "name")
                .populate("mechanicId", "name")
                .lean();

              await notifyUserReservationCompleted(
                reservation.userId,
                r.mechanicId?.name || "mechanic",
                r.serviceId?.name || "service",
                reservationId,
                io,
                clerkUserId
              );
            } catch (err) {
              console.error("Completion notify error:", err);
            }
          }
        }

        // Undo completion
        if (oldStatus === "completed" && newStatus !== "completed") {
          updateData.totalPrice = 0;
          updateData.paymentStatus = "pending";

          const assignedMech = mechanicId || reservation.mechanicId;
          if (assignedMech) {
            await mechanicModel.findByIdAndUpdate(assignedMech, {
              $inc: { tasksAssigned: 1, tasksCompleted: -1 },
            });
          }
        }
      }

      updateData.status = newStatus;
    }

    /* ==========================================================
       3. PRICE UPDATE (AFTER STATUS IS UPDATED)
    ========================================================== */
    if (totalPrice !== undefined && totalPrice !== null && totalPrice !== "") {
      const numericPrice = Number(totalPrice);

      if (isNaN(numericPrice) || numericPrice <= 0) {
        return res.status(400).json({
          success: false,
          message: "Total price must be a positive number",
        });
      }

      if (newStatus !== "completed") {
        return res.status(400).json({
          success: false,
          message: "Total price can only be set when status is completed",
        });
      }

      const previousPrice = reservation.totalPrice || 0;
      const previousPayment = reservation.paymentStatus || "pending";

      updateData.totalPrice = numericPrice;
      updateData.paymentStatus =
        previousPayment === "paid" && previousPrice === numericPrice
          ? "paid"
          : "pending";
    }

    /* ==========================================================
       4. SAVE CHANGES
    ========================================================== */
    const updated = await reservationModel
      .findByIdAndUpdate(reservationId, updateData, { new: true })
      .populate("mechanicId", "name email")
      .lean();

    return res.status(200).json({
      success: true,
      message: "Reservation updated successfully",
      reservation: updated,
    });
  } catch (error) {
    console.error("Error updating reservation:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};




const declineReservation = async (req, res) => {
  try {
    const { reservationId } = req.body;
    const clerkUserId = req.user?.id;

    if (!reservationId) {
      return res.status(400).json({
        success: false,
        message: "Reservation ID is required",
      });
    }

    const reservation = await reservationModel.findById(reservationId);
    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: "Reservation not found",
      });
    }

    const garage = await garageModel.findOne({
      _id: reservation.garageId,
      Ownedby: clerkUserId,
    });

    if (!garage) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to decline this reservation",
      });
    }

    // If a mechanic was assigned, decrement their tasksAssigned count
    if (reservation.mechanicId) {
      await mechanicModel.findByIdAndUpdate(reservation.mechanicId, {
        $inc: { tasksAssigned: -1 },
      });
    }

    const result = await reservationModel.deleteOne({
      _id: reservationId,
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Reservation not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Reservation declined successfully",
    });
  } catch (error) {
    console.error("Error declining reservation:", error);
    res.status(500).json({
      success: false,
      message: "Could not decline the reservation",
    });
  }
};

export {
  listgaragereservations,
  getAllReservations,
  getAllClients,
  declineReservation,
  updateReservation,
};
