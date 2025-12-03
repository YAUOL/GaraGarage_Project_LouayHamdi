import Notification from "../models/notification.js";
const createAndSendNotification = async (notificationData, io) => {
  try {
    const newNotification = new Notification({
      title: notificationData.title,
      content: notificationData.content,
      type: notificationData.type,
      receiver_id: notificationData.receiver_id,
      receiver_type: notificationData.receiver_type,
      sender_id: notificationData.sender_id,
    });
    await newNotification.save(); 
    
    if (notificationData.receiver_type === 'user') {
      io.to(`user-${notificationData.receiver_id}`).emit('new-notification', newNotification);
    } else if (notificationData.receiver_type === 'mechanic') {
      io.to(`mechanic-${notificationData.receiver_id}`).emit('new-notification', newNotification);
    }
    
    return newNotification;     
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error; 
  }
};

export const notifyUserReservationCompleted = async (req, res) => {
  try {
    const { userId, mechanicName, serviceName } = req.body;
    const io = req.app.get('io'); 
    
    const notificationData = {
      title: "Service Completed! 🎉",
      content: `Your ${serviceName} service has been completed by ${mechanicName}. Your vehicle is ready for pickup!`,
      type: "booking",
      receiver_id: userId,
      receiver_type: "user",
      sender_id: req.user?.id 
    };
    
    const notification = await createAndSendNotification(notificationData, io);
    
    res.status(201).json({
      success: true,
      message: "User notified successfully",
      data: notification
    });
    
  } catch (error) {
    console.error('Error notifying user:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const notifyMechanicAssigned = async (req, res) => {
  try {
    const { mechanicId, userName, carDetails, serviceType } = req.body;
    const io = req.app.get('io');
    
    const notificationData = {
      title: "New Assignment! 🔧",
      content: `You've been assigned to perform ${serviceType} on ${carDetails} for ${userName}.`,
      type: "booking",
      receiver_id: mechanicId,
      receiver_type: "mechanic", 
      sender_id: req.user?.id 
    };
    
    const notification = await createAndSendNotification(notificationData, io);
    
    res.status(201).json({
      success: true,
      message: "Mechanic notified successfully", 
      data: notification
    });
    
  } catch (error) {
    console.error('Error notifying mechanic:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
export const notifyUserReservationCompletedDirect = async (userId, mechanicName, serviceName, io, senderId) => {
  try {
    const notificationData = {
      title: "Service Completed! 🎉",
      content: `Your ${serviceName} service has been completed by ${mechanicName}. Your vehicle is ready for pickup!`,
      type: "booking",
      receiver_id: userId,
      receiver_type: "user",
      sender_id: senderId || "system"
    };
    
    const notification = await createAndSendNotification(notificationData, io);
    console.log(`✅ Direct notification sent to user: ${userId}`);
    return notification;
    
  } catch (error) {
    console.error('Error in direct user notification:', error);
    throw error;
  }
};

export const notifyMechanicAssignedDirect = async (mechanicId, userName, carDetails, serviceType, io, senderId) => {
  try {
    const notificationData = {
      title: "New Assignment! 🔧",
      content: `You've been assigned to perform ${serviceType} on ${carDetails} for ${userName}.`,
      type: "booking",
      receiver_id: mechanicId,
      receiver_type: "mechanic",
      sender_id: senderId || "system"
    };
    
    const notification = await createAndSendNotification(notificationData, io);
    console.log(`✅ Direct notification sent to mechanic: ${mechanicId}`);
    return notification;
    
  } catch (error) {
    console.error('Error in direct mechanic notification:', error);
    throw error;
  }
};

export const getUserNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20, unreadOnly = false } = req.query;
    const query = {
    receiver_id: userId,
    receiver_type: "user"
    };
    if (unreadOnly === 'true' || unreadOnly === true) {
    query.read = false;
    }
      const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .populate('sender_id', 'name email'); // Populate sender info
    
    const total = await Notification.countDocuments(query);
    res.json({
      success: true,
      message: "User notifications fetched successfully",
      data: notifications,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        totalItems: total,
        itemsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Error fetching user notifications:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
export const getMechanicNotifications = async (req, res) => {
  try {
    const mechanicId = req.user.id;
    const { page = 1, limit = 20, unreadOnly = false } = req.query;
    const query = {
    receiver_id: mechanicId,
    receiver_type: "mechanic"
    };
      if (unreadOnly === 'true' || unreadOnly === true) {
      query.read = false;
    }
      const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .populate('sender_id', 'name email'); // Populate sender info
    
    const total = await Notification.countDocuments(query);   
    res.json({
      success: true,
      message: "Mechanic notifications fetched successfully",
      data: notifications,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        totalItems: total,
        itemsPerPage: parseInt(limit)
      }
    });  
  } catch (error) {
    console.error('Error fetching mechanic notifications:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
export const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const notification = await Notification.findOneAndUpdate(
      {
        _id: id,
        receiver_id: userId,
      },
      {
        read: true,
        read_at: new Date()
      },
      { new: true }
    );
    
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found or you don't have permission"
      });
    }
    res.json({
      success: true,
      message: "Notification marked as read",
      data: notification
    });  
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
export const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await Notification.updateMany(
      {
        receiver_id: userId,
        read: false
      },
      {
        read: true,
        read_at: new Date()
      }
    );
    res.json({
      success: true,
      message: `Marked ${result.modifiedCount} notifications as read`,
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
export const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const count = await Notification.countDocuments({
      receiver_id: userId,
      read: false
    });
    
    res.json({
      success: true,
      message: "Unread count fetched successfully",
      data: { unreadCount: count }
    });
    
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const notification = await Notification.findOneAndDelete({
      _id: id,
      receiver_id: userId 
    });
    
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found or you don't have permission"
      });
    }
    
    res.json({
      success: true,
      message: "Notification deleted successfully",
      data: notification
    });
    
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
export default {
  notifyUserReservationCompleted,
  notifyMechanicAssigned,
  notifyUserReservationCompletedDirect,
  notifyMechanicAssignedDirect,
  getUserNotifications,
  getMechanicNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
  deleteNotification,
  createAndSendNotification
};