import React, { useState, useEffect, useRef } from "react";
import { Bell, X } from "lucide-react";
import axios from "axios";
import { useAuth } from "@clerk/clerk-react";
import { toast } from "react-toastify";
import { io } from "socket.io-client";

const NotificationDropdown = ({ userType = "user", userId = null }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [socket, setSocket] = useState(null);
  const dropdownRef = useRef(null);
  const { getToken } = useAuth();
  const backendUrl =
    import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";

  const getApiEndpoint = () => {
    if (userType === "mechanic") {
      return `${backendUrl}/api/notifications/mechanic`;
    }
    return `${backendUrl}/api/notifications`;
  };

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const token = userType === "mechanic" ? null : await getToken();
      const headers = {};

      if (userType === "mechanic") {
        const mechanicId = userId || localStorage.getItem("mechanicId");
        if (!mechanicId) return;
        headers["x-mechanic-id"] = mechanicId;
      } else {
        if (!token) return;
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await axios.get(getApiEndpoint(), { headers });

      if (response.data.success) {
        setNotifications(response.data.data || []);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const token = userType === "mechanic" ? null : await getToken();
      const headers = {};

      if (userType === "mechanic") {
        const mechanicId = userId || localStorage.getItem("mechanicId");
        if (!mechanicId) return;
        headers["x-mechanic-id"] = mechanicId;
      } else {
        if (!token) return;
        headers["Authorization"] = `Bearer ${token}`;
      }

      const endpoint =
        userType === "mechanic"
          ? `${backendUrl}/api/notifications/mechanic/unread-count`
          : `${backendUrl}/api/notifications/unread-count`;

      const response = await axios.get(endpoint, { headers });

      if (response.data.success) {
        setUnreadCount(response.data.data?.unreadCount || 0);
      }
    } catch (error) {
      console.error("Error fetching unread count:", error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const token = userType === "mechanic" ? null : await getToken();
      const headers = {};

      if (userType === "mechanic") {
        const mechanicId = userId || localStorage.getItem("mechanicId");
        if (!mechanicId) return;
        headers["x-mechanic-id"] = mechanicId;
      } else {
        if (!token) return;
        headers["Authorization"] = `Bearer ${token}`;
      }

      const endpoint =
        userType === "mechanic"
          ? `${backendUrl}/api/notifications/mechanic/read-all`
          : `${backendUrl}/api/notifications/read-all`;

      const response = await axios.patch(endpoint, {}, { headers });

      if (response.data.success) {
        setNotifications((prev) =>
          prev.map((notif) => ({ ...notif, read: true }))
        );
        setUnreadCount(0);
      }
    } catch (error) {
      console.error("Error marking all as read:", error);
    }
  };

  const deleteNotification = async (notificationId) => {
    try {
      const token = userType === "mechanic" ? null : await getToken();
      const headers = {};

      if (userType === "mechanic") {
        const mechanicId = userId || localStorage.getItem("mechanicId");
        if (!mechanicId) return;
        headers["x-mechanic-id"] = mechanicId;
      } else {
        if (!token) return;
        headers["Authorization"] = `Bearer ${token}`;
      }

      const endpoint =
        userType === "mechanic"
          ? `${backendUrl}/api/notifications/mechanic/${notificationId}`
          : `${backendUrl}/api/notifications/${notificationId}`;

      const response = await axios.delete(endpoint, { headers });

      if (response.data.success) {
        const deletedNotification = notifications.find(
          (n) => n._id === notificationId
        );
        setNotifications((prev) =>
          prev.filter((notif) => notif._id !== notificationId)
        );
        if (deletedNotification && !deletedNotification.read) {
          setUnreadCount((prev) => Math.max(0, prev - 1));
        }
      }
    } catch (error) {
      console.error("Error deleting notification:", error);
    }
  };

  useEffect(() => {
    const currentUserId =
      userId ||
      (userType === "mechanic" ? localStorage.getItem("mechanicId") : null);

    if (!currentUserId) return;

    const newSocket = io(backendUrl, {
      transports: ["websocket", "polling"],
    });

    newSocket.on("connect", () => {
      console.log("Socket connected");
      if (userType === "mechanic") {
        newSocket.emit("join-mechanic-room", currentUserId);
      } else if (userType === "garageOwner") {
        newSocket.emit("join-garage-owner-room", currentUserId);
      } else {
        newSocket.emit("join-user-room", currentUserId);
      }
    });

    newSocket.on("new-notification", (notification) => {
      setNotifications((prev) => [notification, ...prev]);
      setUnreadCount((prev) => prev + 1);
    });

    newSocket.on("disconnect", () => {
      console.log("Socket disconnected");
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, [userType, userId, backendUrl]);

  useEffect(() => {
    if (userType === "mechanic") {
      const mechanicId = userId || localStorage.getItem("mechanicId");
      if (!mechanicId) return;
    }

    fetchNotifications();
    fetchUnreadCount();

    const interval = setInterval(() => {
      fetchUnreadCount();
    }, 30000);

    return () => clearInterval(interval);
  }, [userType, userId]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) {
            fetchNotifications();
          }
        }}
        className="relative p-2 text-gray-700 hover:text-yellow-500 transition-colors"
        aria-label="Notifications"
      >
        <Bell className="w-6 h-6" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-lg shadow-xl border border-gray-200 z-50 max-h-96 overflow-hidden flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-gray-200 flex justify-between items-center">
            <h3 className="font-semibold text-lg">Notifications</h3>
            <div className="flex gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-xs text-blue-600 hover:text-blue-800"
                >
                  Mark all read
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Notifications List */}
          <div className="overflow-y-auto flex-1">
            {loading ? (
              <div className="p-4 text-center text-gray-500">Loading...</div>
            ) : notifications.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                No notifications
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification._id}
                  className={`p-4 border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                    !notification.read ? "bg-blue-50" : ""
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex-1">
                      <p className="font-medium text-sm text-gray-900">
                        {notification.title}
                      </p>
                      <p className="text-xs text-gray-600 mt-1">
                        {notification.content}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        {formatDate(notification.createdAt)}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => deleteNotification(notification._id)}
                        className="p-1 text-gray-500 hover:text-red-600"
                        title="Delete"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;
