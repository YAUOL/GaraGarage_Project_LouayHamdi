import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    content: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      enum: ["reservation", "assignment", "status", "cancellation", "system"],
      default: "system",
    },

    read: {
      type: Boolean,
      default: false,
    },

    read_at: {
      type: Date,
      default: null,
    },

    sender_id: {
      type: String,
      required: false, // system | user | mechanic | owner
    },

    receiver_id: {
      type: String,
      required: true,
    },

    receiver_type: {
      type: String,
      enum: ["user", "mechanic", "garageOwner"],
      required: true,
    },

    related_reservation_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "reservation",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Index to speed up notification listing
notificationSchema.index({ receiver_id: 1, receiver_type: 1, createdAt: -1 });

// Index for unread notifications
notificationSchema.index({ read: 1, receiver_id: 1, receiver_type: 1 });

// Auto-delete notifications after 90 days
notificationSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 90 * 24 * 60 * 60 }
);

const notificationModel =
  mongoose.models.notification ||
  mongoose.model("notification", notificationSchema);

export default notificationModel;
