import express from "express";
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
  deleteNotification,
} from "../controllers/notificationController.js";
import { authenticateUser } from "../middleware/auth.js";
import { authenticateMechanic } from "../middleware/mechanicAuth.js";

const notificationRoute = express.Router();

const setUserReceiverType = (req, res, next) => {
  const userType = req.user?.publicMetadata?.userType;
  if (userType === "garageOwner") {
    req.receiverType = "garageOwner";
  } else {
    req.receiverType = "user";
  }
  next();
};

const setMechanicReceiverType = (req, res, next) => {
  req.receiverType = "mechanic";
  next();
};

notificationRoute.get(
  "/",
  authenticateUser,
  setUserReceiverType,
  getNotifications
);

notificationRoute.get(
  "/unread-count",
  authenticateUser,
  setUserReceiverType,
  getUnreadCount
);

notificationRoute.patch(
  "/:id/read",
  authenticateUser,
  setUserReceiverType,
  markAsRead
);

notificationRoute.patch(
  "/read-all",
  authenticateUser,
  setUserReceiverType,
  markAllAsRead
);

notificationRoute.delete(
  "/:id",
  authenticateUser,
  setUserReceiverType,
  deleteNotification
);

notificationRoute.get(
  "/mechanic",
  authenticateMechanic,
  setMechanicReceiverType,
  getNotifications
);

notificationRoute.get(
  "/mechanic/unread-count",
  authenticateMechanic,
  setMechanicReceiverType,
  getUnreadCount
);

notificationRoute.patch(
  "/mechanic/:id/read",
  authenticateMechanic,
  setMechanicReceiverType,
  markAsRead
);

notificationRoute.patch(
  "/mechanic/read-all",
  authenticateMechanic,
  setMechanicReceiverType,
  markAllAsRead
);

notificationRoute.delete(
  "/mechanic/:id",
  authenticateMechanic,
  setMechanicReceiverType,
  deleteNotification
);

export default notificationRoute;
