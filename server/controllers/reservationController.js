import reservationModel from "../models/reservation.js";
import garageModel from "../models/garage.js";
import mongoose from "mongoose";

import {
  notifyUserReservationCreated,
  notifyUserReservationCancelled,
  notifyGarageOwnerNewReservation,
  notifyGarageOwnerReservationCancelled,
} from "./notificationController.js";


// ======================= CREATE RESERVATION =======================
const createReservation = async (req, res) => {
  try {
    const { serviceId, garageId, carId, reservationDate, tel, description } =
      req.body;

    const userId = req.user?.id;

    // Validate required fields
    if (!userId || !serviceId || !garageId || !carId || !reservationDate) {
      return res
        .status(400)
        .json({ success: false, message: "All required fields are needed" });
    }

    // Validate date
    const reservationDateObj = new Date(reservationDate);
    if (isNaN(reservationDateObj.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Reservation date is invalid",
      });
    }

    // Validate garage
    const garage = await garageModel.findById(garageId);
    if (!garage) {
      return res.status(404).json({
        success: false,
        message: "Selected garage was not found",
      });
    }

    // Validate opening hours
    const openingHours = garage.openingHours || {};
    const openHour = Number(openingHours.open);
    const closeHour = Number(openingHours.close);

    if (
      Number.isInteger(openHour) &&
      Number.isInteger(closeHour) &&
      openHour < closeHour
    ) {
      const reservationHour =
        reservationDateObj.getHours() + reservationDateObj.getMinutes() / 60;
      if (reservationHour < openHour || reservationHour >= closeHour) {
        return res.status(400).json({
          success: false,
          message: `Reservations must be scheduled between ${openHour}:00 and ${closeHour}:00`,
        });
      }
    }

    // Create reservation
    const newReservation = new reservationModel({
      userId,
      serviceId: new mongoose.Types.ObjectId(serviceId),
      garageId: new mongoose.Types.ObjectId(garageId),
      carId: new mongoose.Types.ObjectId(carId),
      reservationDate: reservationDateObj,
      tel: tel || "",
      description: description || "",
    });

    await newReservation.save();

    // Populate for notifications
    const populatedReservation = await reservationModel
      .findById(newReservation._id)
      .populate("serviceId", "name")
      .populate("garageId", "name Ownedby")
      .populate("carId", "brand model year")
      .lean();

    // Send notifications
    const io = req.app.get("io");

    if (io && populatedReservation) {
      // Notify user
      await notifyUserReservationCreated(
        userId,
        populatedReservation.garageId?.name || "the garage",
        populatedReservation.serviceId?.name || "service",
        newReservation._id,
        io,
        userId
      );

      // Notify garage owner
      if (populatedReservation.garageId?.Ownedby) {
        await notifyGarageOwnerNewReservation(
          populatedReservation.garageId.Ownedby,
          req.user?.firstName || "A customer",
          populatedReservation.serviceId?.name || "service",
          newReservation._id,
          io,
          userId
        );
      }
    }

    res.status(201).json({
      success: true,
      message: "Reservation created successfully",
      reservation: newReservation,
    });
  } catch (error) {
    console.error("Error creating reservation:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};



// ======================= GET ALL USER RESERVATIONS =======================
const getReservationById = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res
        .status(400)
        .json({ success: false, message: "User authentication required" });
    }

    const reservations = await reservationModel
      .find({ userId })
      .populate("serviceId", "name description")
      .populate("garageId", "name location")
      .populate("carId", "brand model year plate")
      .lean();

    if (!reservations.length) {
      return res.status(200).json({
        success: true,
        reservations: [],
        message: "No reservations found for this user",
      });
    }

    res.json({ success: true, reservations });
  } catch (error) {
    console.error("Error fetching reservations:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};



// ======================= CANCEL RESERVATION =======================
const cancelReservation = async (req, res) => {
  try {
    const { reservationId } = req.body;
    const userId = req.user?.id;

    if (!reservationId) {
      return res.status(400).json({
        success: false,
        message: "Reservation ID is required",
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User authentication required",
      });
    }

    const reservation = await reservationModel
      .findOne({ _id: reservationId, userId })
      .populate("serviceId", "name")
      .populate("garageId", "name Ownedby")
      .lean();

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message:
          "Reservation not found or you don't have permission to cancel it",
      });
    }

    // Delete reservation
    await reservationModel.deleteOne({ _id: reservationId });

    // Send notifications
    const io = req.app.get("io");

    if (io) {
      await notifyUserReservationCancelled(
        userId,
        reservation.garageId?.name || "the garage",
        reservation.serviceId?.name || "service",
        reservationId,
        io,
        userId
      );

      if (reservation.garageId?.Ownedby) {
        await notifyGarageOwnerReservationCancelled(
          reservation.garageId.Ownedby,
          req.user?.firstName || "A customer",
          reservation.serviceId?.name || "service",
          reservationId,
          io,
          userId
        );
      }
    }

    res.status(200).json({
      success: true,
      message: "Reservation cancelled successfully",
    });
  } catch (error) {
    console.error("Error cancelling reservation:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};



import Stripe from "stripe";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// ======================= COMPLETE PAYMENT =======================
const completePayment = async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({ success: false, message: "Session ID is required" });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status === "paid") {
      const reservation = await reservationModel.findOneAndUpdate(
        { stripeSessionId: sessionId },
        { paymentStatus: "paid" },
        { new: true }
      );

      if (!reservation) {
        return res.status(404).json({ success: false, message: "Reservation not found" });
      }

      return res.json({ success: true, message: "Payment completed successfully", reservation });
    } else {
      return res.status(400).json({ success: false, message: "Payment not completed" });
    }
  } catch (error) {
    console.error("Error completing payment:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export { createReservation, getReservationById, cancelReservation, completePayment };
