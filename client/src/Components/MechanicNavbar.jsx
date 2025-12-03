import React, { useEffect, useState } from "react";
import NotificationDropdown from "./NotificationDropdown";

const MechanicNavbar = () => {
  const [mechanic, setMechanic] = useState(null);

  useEffect(() => {
    const mechanicData = localStorage.getItem("mechanic");
    if (mechanicData) {
      setMechanic(JSON.parse(mechanicData));
    }
  }, []);

  const getInitials = (name) => {
    if (!name) return "M";
    const parts = name.split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <nav className="bg-white px-5 sm:px-10 sticky top-0 z-30 h-16 flex justify-between py-5 flex-row items-center">
      <div className="hidden flex-col lg:flex">
        <h1 className="text-2xl font-bold text-black">
          {mechanic?.garageName || "Dashboard"}
        </h1>
        <p className="text-sm text-gray-400">
          Hello{" "}
          <span className="font-bold">{mechanic?.name || "Mechanic"}</span>{" "}
          Let's check your tasks today
        </p>
      </div>
      <div className="flex lg:hidden flex-row justify-between w-full mr-5">
        <div className="text-black font-bold text-lg">
          {mechanic?.garageName || "Garage"}
        </div>
      </div>
      <div className="md:flex hidden py-3 px-8 flex-row items-center gap-2 bg-gray-200 rounded-2xl">
        <i className="fa-solid fa-magnifying-glass"></i>
        <input
          type="text"
          className="w-40 md:w-full outline-none border-none px-2 bg-transparent"
          placeholder="Search ..."
        />
      </div>
      

      <div className="flex flex-row items-center gap-4 ml-2">
        <NotificationDropdown userType="mechanic" userId={mechanic?._id} />
        {mechanic && (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-yellow-300 flex items-center justify-center text-black font-bold">
              {getInitials(mechanic.name)}
            </div>
            <div className="hidden md:block">
              <p className="text-sm font-semibold text-gray-800">
                {mechanic.name}
              </p>
              <p className="text-xs text-gray-600">Mechanic</p>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default MechanicNavbar;
