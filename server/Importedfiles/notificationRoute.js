import express from "express";
import notificationController from "../controllers/notificationController.js";
import { authenticateUser } from "../middleware/auth.js";

const notificationRoute = express.Router();
notificationRoute.post(
  "/user/completed",
  authenticateUser,
  notificationController.notifyUserReservationCompleted
);
notificationRoute.post(
  "/mechanic/assigned", 
  authenticateUser,
  notificationController.notifyMechanicAssigned
);
notificationRoute.get(
  "/user",
  authenticateUser,
  notificationController.getUserNotifications
);

notificationRoute.get(
  "/mechanic",
  authenticateUser, 
  notificationController.getMechanicNotifications
);
notificationRoute.patch(
  "/:id/read",
  authenticateUser,
  notificationController.markAsRead
);
notificationRoute.patch(
  "/read-all",
  authenticateUser,
  notificationController.markAllAsRead
);
notificationRoute.get(
  "/unread-count",
  authenticateUser,
  notificationController.getUnreadCount
);
notificationRoute.delete(
  "/:id",
  authenticateUser,
  notificationController.deleteNotification
);

export default notificationRoute;