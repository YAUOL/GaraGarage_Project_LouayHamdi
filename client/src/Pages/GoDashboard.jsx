import React, { useEffect, useState, useContext } from "react";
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
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import { Wallet, CalendarDays, Wrench } from "lucide-react";
import { useAuth } from "@clerk/clerk-react";
import { GarageContext } from "../Contexts/GarageContext";

ChartJS.register(
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Tooltip,
  Legend
);

const GoDashboard = () => {
  const { getToken } = useAuth();
  const { selectedGarageId } = useContext(GarageContext);
  const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";

  const [totalBookings, setTotalBookings] = useState(0);
  const [mechanicCount, setMechanicCount] = useState(0);
  const [netIncome, setNetIncome] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reservations, setReservations] = useState([]);

  // === Compute Monthly Sales for Graph ===
  const computeMonthlySales = (reservations) => {
    const monthly = Array(12).fill(0);

    reservations.forEach((r) => {
      if (r.paymentStatus === "paid") {
        const monthIndex = new Date(r.reservationDate).getMonth();
        monthly[monthIndex] += r.totalPrice;
      }
    });

    return monthly;
  };

  const monthlySales = computeMonthlySales(reservations);

  // Fetch Reservations
  const fetchBookings = async () => {
    try {
      const token = await getToken();
      if (!token) return;

      let url = `${backendUrl}/api/garage-owner/reservations/all`;
      if (selectedGarageId) {
        url += `?garageId=${selectedGarageId}`;
      }

      const res = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data.success) {
        const reservations = res.data.reservations || [];

        setReservations(reservations);
        setTotalBookings(res.data.totalReservations || 0);

        // ✅ NEW — Calculate Net Income (only paid)
        const totalPaid = reservations
          .filter(r => r.paymentStatus === "paid")
          .reduce((sum, r) => sum + (r.totalPrice || 0), 0);

        setNetIncome(totalPaid);
      }
    } catch (error) {
      console.error("Error fetching bookings:", error);
    }
  };


  // Fetch Mechanics
  const fetchMechanicCount = async () => {
    try {
      const token = await getToken();
      if (!token) return;

      let url = `${backendUrl}/api/garage-owner/mechanics/count`;
      if (selectedGarageId) {
        url += `?garageId=${selectedGarageId}`;
      }

      const res = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data.success) {
        setMechanicCount(res.data.count || 0);
      }
    } catch (error) {
      console.error("Error fetching mechanic count:", error);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchBookings(), fetchMechanicCount()]);

      setLoading(false);
    };
    loadData();
  }, [selectedGarageId]);

  // === FIXED (stats array added) ===
  const stats = [
    {
      title: "New Net Income",
      value: loading ? "..." : `$${netIncome.toLocaleString()}`,
      change: "-0.5%",
      icon: <Wallet className="w-10 h-10 text-yellow-300" />,
    },
    {
      title: "Total Reservations",
      value: loading ? "..." : totalBookings,
      change: "+10%",
      icon: <CalendarDays className="w-10 h-10 text-yellow-300" />,
    },
    {
      title: "Number of Mechanics",
      value: loading ? "..." : mechanicCount,
      change: "+1",
      icon: <Wrench className="w-10 h-10 text-yellow-300" />,
    },
  ];

  // Sales Chart Data
  const salesData = {
    labels: [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ],
    datasets: [
      {
        label: "Monthly Revenue",
        data: monthlySales,
        borderWidth: 2,
        tension: 0.4,
        borderColor: "#3b82f6",
      },
    ],
  };

  const calendarEvents = [
    { title: "Vehicle Repair - John", date: "2025-01-07" },
    { title: "Maintenance - Alex", date: "2025-01-10" },
  ];

  return (
    <div className="p-4 sm:p-6 space-y-6 bg-[#F5F5F5] min-h-screen">
      {/* Stats Section */}
      <div className="grid grid-cols-1 mx-auto md:grid-cols-2 xl:grid-cols-3 gap-6 w-full">
        {stats.map((item, index) => (
          <div
            key={index}
            className="bg-white rounded-2xl shadow-lg p-6 min-w-[300px] flex items-center justify-between hover:shadow-xl transition-shadow"
          >
            <div>
              <h3 className="text-gray-700 text-sm font-semibold tracking-wide">
                {item.title}
              </h3>

              <p className="text-3xl font-extrabold text-black mt-2">
                {item.value}
              </p>

              <span className="text-sm text-gray-500 mt-1 block">
                {item.change} from last week
              </span>
            </div>

            <div className="flex-shrink-0">{item.icon}</div>
          </div>
        ))}
      </div>

      {/* Graph & Calendar */}
      <div className="flex flex-col xl:flex-row gap-6 w-full">
        {/* Sales Graph */}
        <div className="bg-white rounded-2xl shadow-lg p-6 min-w-[300px] xl:w-[70%]">
          <h2 className="font-semibold text-xl mb-4 text-gray-800">
            Overall Sales
          </h2>

          <div className="w-full overflow-hidden">
            <Line
              data={salesData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    labels: {
                      color: "#333",
                      font: { size: 12, weight: "600" },
                    },
                  },
                },
                scales: {
                  y: { ticks: { color: "#444" }, grid: { color: "#e5e7eb" } },
                  x: { ticks: { color: "#444" }, grid: { display: false } },
                },
              }}
              height={350}
            />
          </div>
        </div>

        {/* Calendar */}
        <div className="bg-white rounded-2xl shadow-lg p-6 min-w-[300px] xl:w-[30%]">
          <h2 className="font-semibold text-xl mb-4 text-gray-800">Calendar</h2>

          <FullCalendar
            plugins={[dayGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            events={calendarEvents}
            height={520}
          />
        </div>
      </div>
    </div>
  );
};

export default GoDashboard;
