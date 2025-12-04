import express from "express";
import {
  createReservation,
  getReservationById,
  cancelReservation,
  verifyPayment,
} from "../controllers/reservationController.js";
import { authenticateUser } from "../middleware/auth.js";
import Reservation from "../models/reservation.js";
import Stripe from "stripe";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
import { authenticateUser2 } from "../middleware/auth2.js";

const reservationRouter = express.Router();

// Create reservation
reservationRouter.post(
  "/createReservation",
  authenticateUser,
  createReservation
);

// Get reservations
reservationRouter.get("/reservations", authenticateUser, getReservationById);

// Cancel reservation
reservationRouter.delete("/cancel", authenticateUser, cancelReservation);

// Verify Payment (Secure alternative to Webhook)
reservationRouter.post("/verify-payment", verifyPayment);

// Stripe checkout
reservationRouter.post("/:id/checkout", authenticateUser2, async (req, res) => {
  try {
    const reservation = await Reservation.findById(req.params.id);

    if (!reservation)
      return res.status(404).json({ message: "Reservation not found" });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: { name: "Reservation Payment" },
            unit_amount: reservation.totalPrice * 100,
          },
          quantity: 1,
        },
      ],
      success_url: `${process.env.CLIENT_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.CLIENT_URL}/cancel`,
    });

    reservation.stripeSessionId = session.id;
    await reservation.save();

    res.json({ url: session.url });
  } catch (err) {
    console.error("Checkout error:", err);
    res.status(500).json({ message: "Payment session creation failed" });
  }
});

export default reservationRouter;
