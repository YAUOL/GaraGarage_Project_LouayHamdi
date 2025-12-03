import notificationModel from "../models/notification.js";
import mongoose from "mongoose";

/* =====================================================
   🔔 Create + Emit Notification (Core Function)
===================================================== */
const createAndSendNotification = async (data, io) => {
  try {
    const { title, content, receiver_id, receiver_type } = data;

    if (!title || !content) {
      throw new Error("Notification title and content are required");
    }
    if (!receiver_id || !receiver_type) {
      throw new Error("Receiver ID and receiver type are required");
    }

    const validTypes = ["user", "mechanic", "garageOwner"];
    if (!validTypes.includes(receiver_type)) {
      throw new Error("Invalid receiver type");
    }

    const newNotification = await notificationModel.create({
      title: data.title,
      content: data.content,
      type: data.type || "system",
      receiver_id: receiver_id,
      receiver_type: receiver_type,
      sender_id: data.sender_id || "system",
      related_reservation_id: data.related_reservation_id || null,
    });

    // 🟩 Emit real-time notification
    if (io) {
      const room = `${receiver_type}-${receiver_id}`;
      io.to(room).emit("new-notification", {
        _id: newNotification._id,
        title: newNotification.title,
        content: newNotification.content,
        type: newNotification.type,
        read: newNotification.read,
        createdAt: newNotification.createdAt,
        related_reservation_id: newNotification.related_reservation_id,
      });
    }

    return newNotification;
  } catch (err) {
    console.error("❌ Error creating notification:", err);
    throw err;
  }
};

/* =====================================================
   📌 Get all notifications (user / mechanic / owner)
===================================================== */
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user?.id || req.mechanic?.id;
    const receiverType = req.receiverType;

    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const { page = 1, limit = 20, unreadOnly = false } = req.query;

    const query = {
      receiver_id: userId,
      receiver_type: receiverType,
    };

    if (unreadOnly === "true") query.read = false;

    const notifications = await notificationModel
      .find(query)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit))
      .populate("related_reservation_id", "status reservationDate")
      .lean();

    const total = await notificationModel.countDocuments(query);

    return res.json({
      success: true,
      message: "Notifications fetched",
      data: notifications,
      pagination: {
        currentPage: Number(page),
        totalPages: Math.ceil(total / Number(limit)),
        totalItems: total,
        itemsPerPage: Number(limit),
      },
    });
  } catch (err) {
    console.error("❌ Error fetching notifications:", err);
    return res.status(500).json({
      success: false,
      message: err.message || "Failed to get notifications",
    });
  }
};

/* =====================================================
   📌 Mark single notification as read
===================================================== */
export const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id || req.mechanic?.id;
    const receiverType = req.receiverType;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid ID" });
    }

    const updated = await notificationModel.findOneAndUpdate(
      {
        _id: id,
        receiver_id: userId,
        receiver_type: receiverType,
      },
      { read: true, read_at: new Date() },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    return res.json({
      success: true,
      message: "Notification marked as read",
      data: updated,
    });
  } catch (err) {
    console.error("❌ Error markAsRead:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

/* =====================================================
   📌 Mark all notifications as read
===================================================== */
export const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user?.id || req.mechanic?.id;
    const receiverType = req.receiverType;

    const result = await notificationModel.updateMany(
      {
        receiver_id: userId,
        receiver_type: receiverType,
        read: false,
      },
      { read: true, read_at: new Date() }
    );

    return res.json({
      success: true,
      message: `${result.modifiedCount} notifications marked as read`,
    });
  } catch (err) {
    console.error("❌ Error markAllAsRead:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

/* =====================================================
   📌 Get unread count
===================================================== */
export const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user?.id || req.mechanic?.id;
    const receiverType = req.receiverType;

    const count = await notificationModel.countDocuments({
      receiver_id: userId,
      receiver_type: receiverType,
      read: false,
    });

    return res.json({
      success: true,
      data: { unreadCount: count },
    });
  } catch (err) {
    console.error("❌ Error getUnreadCount:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

/* =====================================================
   ❌ Delete notification
===================================================== */
export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id || req.mechanic?.id;
    const receiverType = req.receiverType;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid ID" });
    }

    const deleted = await notificationModel.findOneAndDelete({
      _id: id,
      receiver_id: userId,
      receiver_type: receiverType,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    return res.json({
      success: true,
      message: "Notification deleted",
      data: deleted,
    });
  } catch (err) {
    console.error("❌ Error deleteNotification:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

/* =====================================================
   🔔 Notification Helpers (user / mechanic / garage owner)
===================================================== */
export const notifyUserReservationCreated = async (
  userId,
  garageName,
  serviceName,
  reservationId,
  io,
  senderId = "system"
) => {
  return await createAndSendNotification(
    {
      title: "Reservation Created",
      content: `Your reservation for ${serviceName} at ${garageName} has been created.`,
      type: "reservation",
      receiver_id: userId,
      receiver_type: "user",
      sender_id: senderId,
      related_reservation_id: reservationId,
    },
    io
  );
};

export const notifyUserReservationCompleted = async (
  userId,
  mechanicName,
  serviceName,
  reservationId,
  io
) => {
  return await createAndSendNotification(
    {
      title: "Service Completed",
      content: `${mechanicName} completed your ${serviceName} service.`,
      type: "status",
      receiver_id: userId,
      receiver_type: "user",
      related_reservation_id: reservationId,
    },
    io
  );
};

export const notifyUserReservationCancelled = async (
  userId,
  garageName,
  serviceName,
  reservationId,
  io
) => {
  return await createAndSendNotification(
    {
      title: "Reservation Cancelled",
      content: `Your reservation for ${serviceName} at ${garageName} was cancelled.`,
      type: "cancellation",
      receiver_id: userId,
      receiver_type: "user",
      related_reservation_id: reservationId,
    },
    io
  );
};

export const notifyMechanicAssigned = async (
  mechanicId,
  userName,
  carDetails,
  serviceType,
  reservationId,
  io
) => {
  return await createAndSendNotification(
    {
      title: "New Assignment",
      content: `You are assigned to ${serviceType} for ${carDetails} (Client: ${userName}).`,
      type: "assignment",
      receiver_id: mechanicId,
      receiver_type: "mechanic",
      related_reservation_id: reservationId,
    },
    io
  );
};

export const notifyGarageOwnerNewReservation = async (
  ownerId,
  userName,
  serviceName,
  reservationId,
  io
) => {
  return await createAndSendNotification(
    {
      title: "New Reservation",
      content: `${userName} made a reservation for ${serviceName}.`,
      type: "reservation",
      receiver_id: ownerId,
      receiver_type: "garageOwner",
      related_reservation_id: reservationId,
    },
    io
  );
};

export const notifyGarageOwnerReservationCancelled = async (
  ownerId,
  userName,
  serviceName,
  reservationId,
  io
) => {
  return await createAndSendNotification(
    {
      title: "Reservation Cancelled",
      content: `${userName} cancelled reservation for ${serviceName}.`,
      type: "cancellation",
      receiver_id: ownerId,
      receiver_type: "garageOwner",
      related_reservation_id: reservationId,
    },
    io
  );
};

export const notifyGarageOwnerStatusChanged = async (
  ownerId,
  mechanicName,
  serviceName,
  carDetails,
  newStatus,
  reservationId,
  io
) => {
  return await createAndSendNotification(
    {
      title: "Status Updated",
      content: `${mechanicName} updated ${serviceName} for ${carDetails} to status: ${newStatus}`,
      type: "status",
      receiver_id: ownerId,
      receiver_type: "garageOwner",
      related_reservation_id: reservationId,
    },
    io
  );
};

// FINAL EXPORT
export { createAndSendNotification };
