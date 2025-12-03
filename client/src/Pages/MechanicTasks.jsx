import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { Search } from "lucide-react";
import { toast } from "react-toastify";
import DescriptionModal from "../Components/DescriptionModal";

const MechanicTasks = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDescriptionModal, setShowDescriptionModal] = useState(false);
  const [descriptionText, setDescriptionText] = useState("");
  const backendUrl =
    import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const mechanicId = localStorage.getItem("mechanicId");
      if (!mechanicId) {
        toast.error("Please login again");
        return;
      }

      setLoading(true);
      const response = await axios.get(`${backendUrl}/api/mechanic/tasks`, {
        headers: {
          "x-mechanic-id": mechanicId,
        },
      });

      if (response.data.success) {
        setTasks(response.data.tasks || []);
      }
    } catch (error) {
      console.error("Error fetching tasks:", error);
      toast.error("Failed to load tasks");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (reservationId, newStatus) => {
    try {
      const mechanicId = localStorage.getItem("mechanicId");
      if (!mechanicId) {
        toast.error("Please login again");
        return;
      }

      const response = await axios.patch(
        `${backendUrl}/api/mechanic/changeStatus`,
        { reservationId, status: newStatus },
        {
          headers: {
            "x-mechanic-id": mechanicId,
          },
        }
      );

      if (response.data.success) {
        toast.success(`Status updated to ${newStatus}!`);
        fetchTasks();
      }
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error(error.response?.data?.message || "Failed to update status");
    }
  };

  const handleViewDescription = async (reservationId) => {
    try {
      const mechanicId = localStorage.getItem("mechanicId");
      if (!mechanicId) return;

      const response = await axios.get(
        `${backendUrl}/api/mechanic/description/${reservationId}`,
        {
          headers: {
            "x-mechanic-id": mechanicId,
          },
        }
      );

      if (response.data.success) {
        setDescriptionText(
          response.data.description || "No description available"
        );
        setShowDescriptionModal(true);
      }
    } catch (error) {
      console.error("Error fetching description:", error);
      toast.error("Failed to load description");
    }
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const carInfo = task.carId
        ? `${task.carId.brand || ""} ${task.carId.model || ""}`.toLowerCase()
        : "";
      const serviceName = task.serviceId?.name?.toLowerCase() || "";
      const status = task.status?.toLowerCase() || "";

      return (
        carInfo.includes(searchTerm.toLowerCase()) ||
        serviceName.includes(searchTerm.toLowerCase()) ||
        status.includes(searchTerm.toLowerCase())
      );
    });
  }, [searchTerm, tasks]);

  const paginatedTasks = filteredTasks.slice(
    (page - 1) * itemsPerPage,
    page * itemsPerPage
  );
  const totalPages = Math.ceil(filteredTasks.length / itemsPerPage);

  const statusStyles = {
    waiting: "bg-amber-100 text-amber-800",
    pending: "bg-yellow-100 text-yellow-800",
    "in progress": "bg-blue-100 text-blue-800",
    completed: "bg-green-100 text-green-800",
    declined: "bg-red-100 text-red-800",
    default: "bg-gray-100 text-gray-700",
  };

  const renderStatusChip = (status) => {
    const key = status?.toLowerCase() || "default";
    const style = statusStyles[key] || statusStyles.default;
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${style}`}>
        {status || "Unknown"}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="p-6 bg-[#F5F5F5] min-h-screen flex items-center justify-center">
        <p className="text-gray-600">Loading tasks...</p>
      </div>
    );
  }

  return (
    <div className="p-2 sm:p-6 bg-[#F5F5F5] min-h-screen space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">My Tasks</h1>

      {/* Search */}
      <div className="bg-white shadow rounded-2xl p-4 flex">
        <div className="flex items-center w-full bg-gray-100 px-3 py-2 rounded-xl">
          <Search className="text-gray-500 w-5 h-5" />
          <input
            type="text"
            placeholder="Search by car, service, or status..."
            className="bg-transparent w-full outline-none ml-2"
            value={searchTerm}
            onChange={(e) => {
              setPage(1);
              setSearchTerm(e.target.value);
            }}
          />
        </div>
      </div>

      {/* Tasks Table */}
      <div className="bg-white rounded-2xl shadow p-5">
        <h2 className="font-semibold text-lg mb-4">Assigned Reservations</h2>
        {tasks.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-gray-500">You have no tasks assigned yet.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto -mx-5 sm:mx-0">
              <div className="inline-block min-w-full align-middle">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 text-xs sm:text-sm">
                      <th className="p-2 sm:p-3 whitespace-nowrap">No</th>
                      <th className="p-2 sm:p-3 whitespace-nowrap">Vehicle</th>
                      <th className="p-2 sm:p-3 whitespace-nowrap">Service</th>
                      <th className="p-2 sm:p-3 whitespace-nowrap hidden sm:table-cell">
                        Date
                      </th>
                      <th className="p-2 sm:p-3 whitespace-nowrap">Status</th>
                      <th className="p-2 sm:p-3 whitespace-nowrap">
                        Description
                      </th>
                      <th className="p-2 sm:p-3 whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {paginatedTasks.map((task, index) => (
                      <tr
                        key={task._id}
                        className="border-b border-gray-200 text-xs sm:text-sm hover:bg-gray-50"
                      >
                        <td className="p-2 sm:p-3 whitespace-nowrap">
                          {(page - 1) * itemsPerPage + index + 1}
                        </td>
                        <td className="p-2 sm:p-3 whitespace-nowrap">
                          {task.carId
                            ? `${task.carId.brand || ""} ${
                                task.carId.model || ""
                              } ${task.carId.year || ""}`.trim()
                            : "N/A"}
                        </td>
                        <td className="p-2 sm:p-3 whitespace-nowrap">
                          <span className="truncate block max-w-[100px] sm:max-w-none">
                            {task.serviceId?.name || "N/A"}
                          </span>
                        </td>
                        <td className="p-2 sm:p-3 whitespace-nowrap hidden sm:table-cell">
                          {new Date(task.reservationDate).toLocaleString()}
                        </td>
                        <td className="p-2 sm:p-3 whitespace-nowrap">
                          {renderStatusChip(task.status)}
                        </td>
                        <td className="p-2 sm:p-3 max-w-[120px] sm:max-w-xs">
                          {task.description ? (
                            <button
                              onClick={() => handleViewDescription(task._id)}
                              className="text-blue-600 hover:text-blue-800 underline cursor-pointer text-xs sm:text-sm truncate block w-full text-left"
                            >
                              {task.description.length > 20
                                ? task.description.substring(0, 15) + "..."
                                : task.description}
                            </button>
                          ) : (
                            "N/A"
                          )}
                        </td>
                        <td className="p-2 sm:p-3 whitespace-nowrap">
                          <select
                            value={task.status || "Waiting"}
                            onChange={(e) =>
                              handleStatusChange(task._id, e.target.value)
                            }
                            className="px-2 py-1 sm:px-3 sm:py-1 border rounded-lg text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white w-full sm:w-auto"
                          >
                            <option value="Waiting">Waiting</option>
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center gap-3 mt-4">
                <button
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                  className="px-4 py-2 rounded-lg bg-gray-200 disabled:opacity-40"
                >
                  Prev
                </button>
                <span className="px-4 py-2 font-semibold text-gray-700">
                  Page {page} / {totalPages}
                </span>
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage(page + 1)}
                  className="px-4 py-2 rounded-lg bg-gray-200 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <DescriptionModal
        isOpen={showDescriptionModal}
        onClose={() => setShowDescriptionModal(false)}
        title="Reservation Description"
        description={descriptionText}
      />
    </div>
  );
};

export default MechanicTasks;
