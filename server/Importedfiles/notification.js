import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
    title: { type: String, required: true },
    content: String,
    read: {
        type: Boolean,
        default: false
    },
    sender_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
        required: true,
    },
    receiver_id: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
    },
    receiver_type: {
        type: String,
        enum: ['user', 'mechanic'],  
        required: true
    }
}, {
    timestamps: true
});
notificationSchema.index({ 
    receiver_id: 1, 
    receiver_type: 1, 
    createdAt: -1 
});

notificationSchema.index({ 
    read: 1, 
    receiver_id: 1 
});

notificationSchema.index({ 
    createdAt: 1 
}, { 
    expireAfterSeconds: 30 * 24 * 60 * 60 
});
const Notification = mongoose.models.notification || mongoose.model("notification", notificationSchema);
export default Notification;