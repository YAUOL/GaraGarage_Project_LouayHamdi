import React, { createContext, useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { useAuth } from "@clerk/clerk-react";

export const GarageContext = createContext();

export const GarageProvider = ({ children }) => {
  const backendUrl = import.meta.env.VITE_BACKEND_URL;

  // Clerk auth (optional)
  const { getToken, isLoaded } = useAuth();

  const [open, setOpen] = useState(false);
  const [services, setServices] = useState([]);

  // Selected garage
  const [selectedGarageId, setSelectedGarageId] = useState(() => {
    return localStorage.getItem("selectedGarageId") || null;
  });
  const [selectedGarageName, setSelectedGarageName] = useState(null);

  // Garage list
  const [garages, setGarages] = useState([]);

  const handleOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);

  // ===================================
  // FETCH GARAGES FOR LOGGED GARAGE OWNER
  // ===================================
  const fetchGarages = async () => {
    try {
      const token = await getToken();

      // If using Clerk, wait until ready
      if (!isLoaded) return;
      if (!token) return;

      const res = await axios.get(`${backendUrl}/api/garage-owner/my-garages`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const garageList = res.data.garages || [];
      setGarages(garageList);

      // Auto-select if none saved
      const savedGarageId = localStorage.getItem("selectedGarageId");

      if (!savedGarageId && garageList.length > 0) {
        const firstGarage = garageList[0];

        setSelectedGarageId(firstGarage._id);
        setSelectedGarageName(firstGarage.name);

        localStorage.setItem("selectedGarageId", firstGarage._id);
      } else if (savedGarageId) {
        const found = garageList.find((g) => g._id === savedGarageId);
        if (found) {
          setSelectedGarageName(found.name);
        }
      }
    } catch (error) {
      console.error("Error fetching garages:", error);
    }
  };

  // ===================================
  // SELECT GARAGE
  // ===================================
  const handleSelectGarage = (garageId) => {
    setSelectedGarageId(garageId);
    localStorage.setItem("selectedGarageId", garageId);

    const found = garages.find((g) => g._id === garageId);
    if (found) setSelectedGarageName(found.name);
  };

  const handleClearSelectedGarage = () => {
    setSelectedGarageId(null);
    setSelectedGarageName(null);
    localStorage.removeItem("selectedGarageId");
  };

  // ===================================
  // FETCH SERVICES (PUBLIC)
  // ===================================
  const getServicesData = async () => {
    try {
      const response = await axios.get(`${backendUrl}/api/service/services`);
      if (response.data.success) {
        setServices(response.data.services);
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.error(error);
      toast.error(error.message);
    }
  };

  useEffect(() => {
    getServicesData();
  }, []);

  // Load garages when Clerk auth is ready
  useEffect(() => {
    if (isLoaded) fetchGarages();
  }, [isLoaded]);

  // Keep garage name updated if list changes
  useEffect(() => {
    if (selectedGarageId && garages.length > 0) {
      const found = garages.find((g) => g._id === selectedGarageId);
      if (found) setSelectedGarageName(found.name);
    }
  }, [garages, selectedGarageId]);

  // ===================================
  // CONTEXT VALUE
  // ===================================
  const value = {
    open,
    handleOpen,
    handleClose,

    // Services
    services,

    // Garages
    garages,
    selectedGarageId,
    selectedGarageName,
    handleSelectGarage,
    handleClearSelectedGarage,
  };

  return (
    <GarageContext.Provider value={value}>
      {children}
    </GarageContext.Provider>
  );
};
