import express from "express";
import cors from "cors";
import "dotenv/config";
import connectDB from "./config/mongodb.js";
import connectCloudinary from "./config/cloudinary.js";
import userRouter from "./routes/userRoute.js";
import garageRouter from "./routes/garageRoute.js";
import serviceRouter from "./routes/serviceRoute.js";
import reservationRouter from "./routes/reservationRoute.js";
import carRoute from "./routes/carRoute.js";
import garageOwnerRoute from "./routes/garageOwnerRoute.js";
import reservationModel from "./models/reservation.js";
import mechanicRouter from "./routes/mechanicRoute.js";
import http from "http";
import { Server } from "socket.io";
import Stripe from "stripe";
import notificationRoute from "./routes/notificationRoute.js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const app = express();
const port = process.env.PORT || 4000;

connectDB();
connectCloudinary();

// ====== HTTP SERVER (REQUIRED FOR SOCKET.IO) ======
const server = http.createServer(app);

// ====== SOCKET.IO ======
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

app.set("io", io);

// ====== BODY PARSING ======
app.use(express.urlencoded({ extended: true }));

app.use(
  express.json({
    verify: (req, res, buf) => {
      if (req.originalUrl.startsWith("/webhook")) {
        req.rawBody = buf; // Stripe Webhook requires RAW body
      }
    },
  })
);

// ====== CORS ======
app.use(
  cors({
    origin: "*",
    allowedHeaders: ["Content-Type", "Authorization", "x-mechanic-id"],
  })
);

// ====== REQUEST LOGGER ======
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// ====== ROUTES ======
app.use("/api/user", userRouter);
app.use("/api/garage", garageRouter);
app.use("/api/service", serviceRouter);
app.use("/api/Reservation", reservationRouter);
app.use("/api/cars", carRoute);
app.use("/api/garage-owner", garageOwnerRoute);
app.use("/api/mechanic", mechanicRouter);
app.use("/api/notifications", notificationRoute);

// ====== STRIPE WEBHOOK (RAW BODY) ======
app.post("/webhook", (req, res) => {
  const sig = req.headers["stripe-signature"];

  console.log("Webhook received");
  console.log("Signature:", sig ? "Present" : "Missing");
  console.log("RawBody size:", req.rawBody ? req.rawBody.length : "Missing");
  console.log("Secret:", process.env.STRIPE_WEBHOOK_SECRET ? "Present" : "Missing");

  try {
    if (!req.rawBody) {
      throw new Error("Raw body is missing. Ensure express.json verify hook is working.");
    }

    const event = stripe.webhooks.constructEvent(
      req.rawBody,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;

      reservationModel
        .findOneAndUpdate(
          { stripeSessionId: session.id },
          { paymentStatus: "paid" },
          { new: true }
        )
        .then((updated) => {
          console.log("Payment OK:", updated?._id);
        });
    }

    res.json({ received: true });
  } catch (err) {
    console.error("Webhook Error:", err.message);
    res.status(400).send(`Webhook Error: ${err.message}`);
  }
});

// ====== ROOT TEST ROUTE ======
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "APIs WORKING - Now with WebSocket Support!",
    websocket: "Enabled",
    timestamp: new Date().toISOString(),
  });
});

// ====== SOCKET.IO EVENTS ======
io.on("connection", (socket) => {
  console.log("New WebSocket connection:", socket.id);

  socket.on("join-user-room", (userId) => {
    if (userId) {
      socket.join(`user-${userId}`);
      console.log(`User ${userId} joined notification room`);
    }
  });

  socket.on("join-garage-owner-room", (garageOwnerId) => {
    if (garageOwnerId) {
      socket.join(`garageOwner-${garageOwnerId}`);
      console.log(`Garage Owner ${garageOwnerId} joined notification room`);
    }
  });

  socket.on("join-mechanic-room", (mechanicId) => {
    if (mechanicId) {
      socket.join(`mechanic-${mechanicId}`);
      console.log(`Mechanic ${mechanicId} joined notification room`);
    }
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

// ====== ERROR HANDLER ======
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

// ====== START SERVER (ONLY ONCE!) ======
server.listen(port, () => {
  console.log("=".repeat(50));
  console.log("Server started on PORT: " + port);
  console.log("WebSocket server enabled");
  console.log("HTTP Server: http://localhost:" + port);
  console.log("WebSocket URL: ws://localhost:" + port);
  console.log("=".repeat(50));
});
