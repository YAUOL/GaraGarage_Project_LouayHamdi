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
import http from "http";
import { Server } from "socket.io";
import notificationRoute from "./routes/notificationRoute.js";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});
const port = process.env.PORT || 4000;
connectDB();
connectCloudinary();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

app.use("/api/user", userRouter);
app.use("/api/garage", garageRouter);
app.use("/api/service", serviceRouter);
app.use("/api/Reservation", reservationRouter);
app.use("/api/cars", carRoute);
app.use("/api/garage-owner", garageOwnerRoute);
app.use("/api/notifications", notificationRoute);

app.get("/", (req, res) => {
  res.send("APIs WORKING");
});

app.set("io", io);
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

server.listen(port, () => {
  console.log("=".repeat(50));
  console.log("🚀 Server started on PORT: " + port);
  console.log("🔌 WebSocket server enabled");
  console.log("📍 HTTP Server: http://localhost:" + port);
  console.log("📡 WebSocket URL: ws://localhost:" + port);
  console.log("=".repeat(50));
});

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "APIs WORKING - Now with WebSocket Support! 🚀",
    websocket: "Enabled",
    timestamp: new Date().toISOString(),
  });
});
io.on("connection", (socket) => {
  console.log("🔌 New WebSocket connection:", socket.id);

  socket.on("join-user-room", (userId) => {
    if (userId) {
      socket.join(`user-${userId}`);
      console.log(`👤 User ${userId} joined notification room`);
    }
  });
  socket.on("join-mechanic-room", (mechanicId) => {
    if (mechanicId) {
      socket.join(`mechanic-${mechanicId}`);
      console.log(`🔧 Mechanic ${mechanicId} joined notification room`);
    }
  });

  socket.on("disconnect", () => {
    console.log("❌ User disconnected:", socket.id);
  });
});
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});
