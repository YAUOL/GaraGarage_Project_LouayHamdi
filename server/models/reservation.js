import mongoose from "mongoose";

const reservationSchema = mongoose.Schema({
  userId: { type: String, required: true },

  garageId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "garage",
    required: true,
  },

  serviceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "service",
    required: true,
  },

  status: {
    type: String,
    default: "waiting",
  },

  carId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Car",
    required: true,
  },

  
  mechanicId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "mechanic",
    default: null,
  },

  description: String,
  customerPhotos: String,

  totalPrice: {
  type: Number,
  required: true,
  default: 0,
},

paymentStatus: {
  type: String,
  enum: ["pending", "paid"],
  default: "pending",
},

stripeSessionId: {
  type: String,
  default: null,
},

  reservationDate: {
    type: Date,
    required: true,
  },

  createdAt: {
    type: Date,
  },

  updatedAt: {
    type: Date,
  },
});

const reservationModel =
  mongoose.models.reservation ||
  mongoose.model("reservation", reservationSchema);

export default reservationModel;
