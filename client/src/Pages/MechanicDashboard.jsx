import React, { useEffect, useState } from "react";
import axios from "axios";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Tooltip,
  Legend,
} from "chart.js";
import { Wrench, CheckCircle, Clock } from "lucide-react";
import { toast } from "react-toastify";

ChartJS.register(
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Tooltip,
  Legend
);

const MechanicDashboard = () => {
  const backendUrl =
    import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";
  const [stats, setStats] = useState({
    garageName: "",
    tasksAssigned: 0,
    tasksCompleted: 0,
    loading: true,
  });
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    fetchStats();
    fetchTasks();
  }, []);

  const fetchStats = async () => {
    try {
      const mechanicId = localStorage.getItem("mechanicId");
      if (!mechanicId) {
        toast.error("Please login again");
        return;
      }

      const response = await axios.get(`${backendUrl}/api/mechanic/stats`, {
        headers: {
          "x-mechanic-id": mechanicId,
        },
      });

      if (response.data.success) {
        setStats({
          garageName: response.data.mechanic.garageName,
          tasksAssigned: response.data.mechanic.tasksAssigned,
          tasksCompleted: response.data.mechanic.tasksCompleted,
          loading: false,
        });
      }
    } catch (error) {
      console.error("Error fetching stats:", error);
      toast.error("Failed to load dashboard stats");
      setStats((prev) => ({ ...prev, loading: false }));
    }
  };

  const fetchTasks = async () => {
    try {
      const mechanicId = localStorage.getItem("mechanicId");
      if (!mechanicId) return;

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
    }
  };

  const prepareChartData = () => {
    const last7Days = [];
    const completedCounts = [];
    const assignedCounts = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      last7Days.push(dateStr);

      const dayStart = new Date(date);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(date);
      dayEnd.setHours(23, 59, 59, 999);

      const dayTasks = tasks.filter((task) => {
        const taskDate = new Date(task.updatedAt || task.createdAt);
        return taskDate >= dayStart && taskDate <= dayEnd;
      });

      completedCounts.push(
        dayTasks.filter((t) => t.status?.toLowerCase() === "completed").length
      );
      assignedCounts.push(dayTasks.length);
    }

    return {
      labels: last7Days,
      datasets: [
        {
          label: "Tasks Completed",
          data: completedCounts,
          borderColor: "#10B981",
          backgroundColor: "rgba(16, 185, 129, 0.1)",
          tension: 0.4,
        },
        {
          label: "Tasks Assigned",
          data: assignedCounts,
          borderColor: "#FFDE01",
          backgroundColor: "rgba(255, 222, 1, 0.1)",
          tension: 0.4,
        },
      ],
    };
  };

  const chartData = prepareChartData();

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          stepSize: 1,
        },
      },
    },
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 bg-[#F5F5F5] min-h-screen">
      {/* Stats Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
        <div className="bg-white rounded-2xl shadow p-5 flex items-center justify-between">
          <div className="flex-1">
            <h3 className="text-black text-sm font-medium">Garage</h3>
            <p className="text-xl sm:text-2xl lg:text-3xl font-bold mt-1 truncate">
              {stats.loading ? "..." : stats.garageName}
            </p>
          </div>
          <div className="ml-4 flex-shrink-0">
            <Wrench className="w-8 h-8 sm:w-10 sm:h-10 text-yellow-300" />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow p-5 flex items-center justify-between">
          <div className="flex-1">
            <h3 className="text-black text-sm font-medium">Total Tasks</h3>
            <p className="text-xl sm:text-2xl lg:text-3xl font-bold mt-1">
              {stats.loading ? "..." : stats.tasksAssigned}
            </p>
            <span className="text-xs sm:text-sm text-gray-500">
              Assigned to you
            </span>
          </div>
          <div className="ml-4 flex-shrink-0">
            <Clock className="w-8 h-8 sm:w-10 sm:h-10 text-yellow-300" />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow p-5 flex items-center justify-between sm:col-span-2 lg:col-span-1">
          <div className="flex-1">
            <h3 className="text-black text-sm font-medium">Completed</h3>
            <p className="text-xl sm:text-2xl lg:text-3xl font-bold mt-1">
              {stats.loading ? "..." : stats.tasksCompleted}
            </p>
            <span className="text-xs sm:text-sm text-gray-500">
              Tasks finished
            </span>
          </div>
          <div className="ml-4 flex-shrink-0">
            <CheckCircle className="w-8 h-8 sm:w-10 sm:h-10 text-green-500" />
          </div>
        </div>
      </div>

      {/* Chart Section */}
      <div className="bg-white rounded-2xl shadow p-5 overflow-hidden">
        <h2 className="font-semibold text-lg mb-4">
          Task Activity (Last 7 Days)
        </h2>
        <div className="w-full overflow-x-auto">
          <div className="min-w-[300px] w-full" style={{ height: "400px" }}>
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default MechanicDashboard;
