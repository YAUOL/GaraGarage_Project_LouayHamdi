import mechanicModel from "../models/mechanic.js";
import garageModel from "../models/garage.js";
import validator from "validator";
import mongoose from "mongoose";
import crypto from "crypto";
import {
  encryptPassword,
  decryptPassword,
} from "../utils/passwordEncryption.js";

const generatePassword = () => {
  const length = 8;
  const charset =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const randomBytes = crypto.randomBytes(length);
  return Array.from(randomBytes)
    .map((byte) => charset[byte % charset.length])
    .join("");
};

const createMechanic = async (req, res) => {
  try {
    const { name, email, salary, hours, garageId, password } = req.body;
    const clerkUserId = req.user?.id;
    const garages = await garageModel.find({ Ownedby: clerkUserId });

    if (!garages.length) {
      return res.status(403).json({
        success: false,
        message: "You must own at least one garage to create mechanics",
      });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email",
      });
    }

    const existingMechanic = await mechanicModel.findOne({ email });
    if (existingMechanic) {
      return res.status(400).json({
        success: false,
        message: "A mechanic with this email already exists",
      });
    }

    let selectedGarageId = garageId;

    if (selectedGarageId) {
      const garage = await garageModel.findOne({
        _id: selectedGarageId,
        Ownedby: clerkUserId,
      });
      if (!garage) {
        return res.status(403).json({
          success: false,
          message: "You don't own this garage or garage doesn't exist",
        });
      }
    } else {
      selectedGarageId = garages[0]._id;
    }

    const mechanicPassword = password || generatePassword();
    const encryptedPassword = encryptPassword(mechanicPassword);

    const newMechanic = new mechanicModel({
      name,
      email,
      password: encryptedPassword,
      salary: Number(salary),
      hours: Number(hours),
      ownedBy: clerkUserId,
      garageId: selectedGarageId,
    });

    const savedMechanic = await newMechanic.save();

    res.status(201).json({
      success: true,
      message: "Mechanic created successfully",
      mechanic: {
        _id: savedMechanic._id,
        name: savedMechanic.name,
        email: savedMechanic.email,
        password: mechanicPassword,
        salary: savedMechanic.salary,
        hours: savedMechanic.hours,
        ownedBy: savedMechanic.ownedBy,
        garageId: savedMechanic.garageId,
        createdAt: savedMechanic.createdAt,
      },
    });
  } catch (error) {
    console.error("Error creating mechanic:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getAllMechanics = async (req, res) => {
  try {
    const clerkUserId = req.user?.id;
    const { garageId } = req.query;

    let query = { ownedBy: clerkUserId };

    if (garageId) {
      query.garageId = garageId;
    }

    const mechanics = await mechanicModel
      .find(query)
      .populate("garageId", "name location")
      .sort({ createdAt: -1 });

    const mechanicsWithPassword = mechanics.map((mechanic) => {
      let decryptedPassword = null;
      try {
        if (mechanic.password) {
          decryptedPassword = decryptPassword(mechanic.password);
        }
      } catch (error) {
        console.error(
          `Error decrypting password for mechanic ${mechanic._id}:`,
          error
        );
      }

      const mechanicObj = mechanic.toObject();
      return {
        ...mechanicObj,
        password: decryptedPassword,
      };
    });

    res.status(200).json({
      success: true,
      mechanics: mechanicsWithPassword,
      count: mechanicsWithPassword.length,
    });
  } catch (error) {
    console.error("Error fetching mechanics:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getMechanicById = async (req, res) => {
  try {
    const { id } = req.params;
    const clerkUserId = req.user?.id;

    const mechanic = await mechanicModel
      .findOne({ _id: id, ownedBy: clerkUserId })
      .populate("garageId", "name location")
      .select("-password");

    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: "Mechanic not found or you don't have permission to view it",
      });
    }

    res.status(200).json({
      success: true,
      mechanic: mechanic,
    });
  } catch (error) {
    console.error("Error fetching mechanic:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateMechanic = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, salary, hours, garageId } = req.body;
    const clerkUserId = req.user?.id;

    const existingMechanic = await mechanicModel.findOne({
      _id: id,
      ownedBy: clerkUserId,
    });

    if (!existingMechanic) {
      return res.status(404).json({
        success: false,
        message: "Mechanic not found or you don't have permission to update it",
      });
    }

    if (email && email !== existingMechanic.email) {
      if (!validator.isEmail(email)) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid email",
        });
      }

      const emailExists = await mechanicModel.findOne({
        email,
        _id: { $ne: id },
      });
      if (emailExists) {
        return res.status(400).json({
          success: false,
          message: "A mechanic with this email already exists",
        });
      }
    }

    if (garageId) {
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
    }

    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (salary !== undefined) updateData.salary = Number(salary);
    if (hours !== undefined) updateData.hours = Number(hours);
    if (garageId !== undefined) updateData.garageId = garageId || null;
    updateData.updatedAt = new Date();

    const updatedMechanic = await mechanicModel
      .findByIdAndUpdate(id, updateData, { new: true })
      .populate("garageId", "name location")
      .select("-password");

    res.status(200).json({
      success: true,
      message: "Mechanic updated successfully",
      mechanic: updatedMechanic,
    });
  } catch (error) {
    console.error("Error updating mechanic:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteMechanic = async (req, res) => {
  try {
    const { id } = req.params;
    const clerkUserId = req.user?.id;

    const mechanic = await mechanicModel.findOneAndDelete({
      _id: id,
      ownedBy: clerkUserId,
    });

    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: "Mechanic not found or you don't have permission to delete it",
      });
    }

    res.status(200).json({
      success: true,
      message: "Mechanic deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getMechanicPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const clerkUserId = req.user?.id;

    const mechanic = await mechanicModel
      .findOne({
        _id: id,
        ownedBy: clerkUserId,
      })
      .select("password");

    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: "Mechanic not found or you don't have permission to view it",
      });
    }

    let decryptedPassword = null;
    try {
      if (mechanic.password) {
        decryptedPassword = decryptPassword(mechanic.password);
      }
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Failed to decrypt password",
      });
    }

    res.status(200).json({
      success: true,
      password: decryptedPassword,
    });
  } catch (error) {
    console.error("Error fetching mechanic password:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getMechanicCount = async (req, res) => {
  try {
    const clerkUserId = req.user?.id;
    const { garageId } = req.query;

    let query = { ownedBy: clerkUserId };

    if (garageId) {
      query.garageId = garageId;
    }

    const count = await mechanicModel.countDocuments(query);

    res.status(200).json({
      success: true,
      count: count,
    });
  } catch (error) {
    console.error("Error fetching mechanic count:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const mechanicLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const mechanic = await mechanicModel.findOne({ email });

    if (!mechanic) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    let decryptedPassword;
    try {
      decryptedPassword = decryptPassword(mechanic.password);
    } catch (error) {
      console.error("Error decrypting password:", error);
      return res.status(500).json({
        success: false,
        message: "Authentication error",
      });
    }

    if (password !== decryptedPassword) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const garage = await garageModel.findById(mechanic.garageId).select("name");

    res.status(200).json({
      success: true,
      mechanic: {
        _id: mechanic._id,
        name: mechanic.name,
        email: mechanic.email,
        garageId: mechanic.garageId,
        garageName: garage?.name || "Unknown Garage",
        tasksAssigned: mechanic.tasksAssigned,
        tasksCompleted: mechanic.tasksCompleted,
      },
    });
  } catch (error) {
    console.error("Error in mechanic login:", error);
    res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
};

const getAllTasks = async (req, res) => {
  try {
    const mechanicId = req.mechanic?.id;
    if (!mechanicId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const reservationModel = (await import("../models/reservation.js")).default;
    const tasks = await reservationModel
      .find({ mechanicId: new mongoose.Types.ObjectId(mechanicId) })
      .populate("carId", "brand model plate year")
      .populate("serviceId", "name")
      .populate("garageId", "name")
      .sort({ createdAt: -1 });

    if (!tasks || tasks.length === 0) {
      return res.status(200).json({
        success: true,
        message: "You have no tasks for now!",
        tasks: [],
      });
    }

    res.status(200).json({ success: true, tasks });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "We could not bring all the tasks",
    });
  }
};

const changestatusToCompleted = async (req, res) => {
  try {
    const mechanicId = req.mechanic?.id;
    const { reservationId, status } = req.body;

    if (!mechanicId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (!reservationId) {
      return res.status(400).json({
        success: false,
        message: "Reservation ID is required",
      });
    }

    if (!status) {
      return res.status(400).json({
        success: false,
        message: "Status is required",
      });
    }

    const reservationModel = (await import("../models/reservation.js")).default;
    const garageModel = (await import("../models/garage.js")).default;
    const { notifyGarageOwnerStatusChanged, notifyUserReservationCompleted } = await import("./notificationController.js");

    const oldReservation = await reservationModel
      .findOne({
        _id: reservationId,
        mechanicId: new mongoose.Types.ObjectId(mechanicId),
      })
      .populate("garageId", "Ownedby name")
      .populate("serviceId", "name")
      .populate("carId", "brand model year")
      .populate("mechanicId", "name");

    if (!oldReservation) {
      return res.status(403).json({
        success: false,
        message:
          "You do not have the right permission or reservation not found",
      });
    }

    const oldStatus = oldReservation.status?.toLowerCase();
    const newStatus = status.toLowerCase();
    const hasStatusChanged = oldStatus !== newStatus;

    const reservation = await reservationModel.findOneAndUpdate(
      {
        _id: reservationId,
        mechanicId: new mongoose.Types.ObjectId(mechanicId),
      },
      {
        $set: { status: status, updatedAt: new Date() },
      },
      {
        new: true,
      }
    ).populate("garageId", "Ownedby name")
     .populate("serviceId", "name")
     .populate("carId", "brand model year")
     .populate("mechanicId", "name");

    if (hasStatusChanged) {
      const mechanic = await mechanicModel.findById(mechanicId);
      if (mechanic) {
        if (newStatus === "completed" && oldStatus !== "completed") {
          await mechanicModel.findByIdAndUpdate(mechanicId, {
            $inc: { tasksCompleted: 1, tasksAssigned: -1 },
          });
        } else if (oldStatus === "completed" && newStatus !== "completed") {
          await mechanicModel.findByIdAndUpdate(mechanicId, {
            $inc: { tasksAssigned: 1, tasksCompleted: -1 },
          });
        }
      }

      // Send notifications
      const io = req.app.get("io");
      if (io && reservation) {
        // Notify garage owner about status change
        if (reservation.garageId?.Ownedby) {
          const mechanicName = reservation.mechanicId?.name || "A mechanic";
          const serviceName = reservation.serviceId?.name || "service";
          const carDetails = reservation.carId
            ? `${reservation.carId.brand} ${reservation.carId.model} (${reservation.carId.year})`
            : "vehicle";
          
          await notifyGarageOwnerStatusChanged(
            reservation.garageId.Ownedby,
            mechanicName,
            serviceName,
            carDetails,
            newStatus,
            reservationId,
            io
          );
        }

        // Notify user if status is completed
        if (newStatus === "completed" && oldStatus !== "completed") {
          const mechanicName = reservation.mechanicId?.name || "mechanic";
          const serviceName = reservation.serviceId?.name || "service";
          
          await notifyUserReservationCompleted(
            reservation.userId,
            mechanicName,
            serviceName,
            reservationId,
            io,
            mechanicId
          );
        }
      }
    }

    res.status(200).json({ success: true, reservation });
  } catch (error) {
    console.error("We could not change the status", error);
    res.status(500).json({
      success: false,
      message: "We could not change the status",
    });
  }
};

const getDescription = async (req, res) => {
  try {
    const { reservationId } = req.params;
    const mechanicId = req.mechanic?.id;

    if (!mechanicId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (!reservationId) {
      return res.status(400).json({
        success: false,
        message: "reservationId is required",
      });
    }

    const reservationModel = (await import("../models/reservation.js")).default;
    const reservation = await reservationModel
      .findOne({
        _id: reservationId,
        mechanicId: new mongoose.Types.ObjectId(mechanicId),
      })
      .select("description");

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: "Reservation not found or you don't have permission",
      });
    }

    return res.status(200).json({
      success: true,
      description: reservation.description,
    });
  } catch (error) {
    console.error("We could not get the description", error);
    return res.status(500).json({
      success: false,
      message: "We could not get the description",
    });
  }
};

const getMechanicStats = async (req, res) => {
  try {
    const mechanicId = req.mechanic?.id;
    if (!mechanicId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const mechanic = await mechanicModel
      .findById(mechanicId)
      .populate("garageId", "name")
      .select("name email garageId tasksAssigned tasksCompleted");

    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: "Mechanic not found",
      });
    }

    res.status(200).json({
      success: true,
      mechanic: {
        _id: mechanic._id,
        name: mechanic.name,
        email: mechanic.email,
        garageName: mechanic.garageId?.name || "Unknown Garage",
        tasksAssigned: mechanic.tasksAssigned || 0,
        tasksCompleted: mechanic.tasksCompleted || 0,
      },
    });
  } catch (error) {
    console.error("Error fetching mechanic stats:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch mechanic stats",
    });
  }
};

export {
  createMechanic,
  getAllMechanics,
  getMechanicById,
  updateMechanic,
  deleteMechanic,
  getMechanicPassword,
  getMechanicCount,
  mechanicLogin,
  getAllTasks,
  changestatusToCompleted,
  getDescription,
  getMechanicStats,
};
