import React from "react";
import { Link, useNavigate } from "react-router-dom";

const MechanicSidebar = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("mechanic");
    localStorage.removeItem("mechanicId");
    navigate("/");
  };

  return (
    <aside className="w-64 bg-black hidden lg:flex flex-col h-screen sticky top-0 py-10 px-5 gap-20">
      <div className="w-full">
        <img src="/logo.png" className="w-full" alt="" />
      </div>
      <div>
        <ul className="text-white text-sm flex gap-5 flex-col">
          <Link
            to="/mechanic-dashboard"
            className="flex flex-row gap-5 items-center w-full"
          >
            <li className="py-5 w-full px-5 flex flex-row gap-5 items-center rounded-2xl cursor-pointer hover:bg-yellow-300 group transition-colors duration-300 ease-in-out">
              <i className="fa-solid fa-table-columns text-yellow-300 group-hover:text-black transition-colors duration-300 ease-in-out"></i>
              <p className="group-hover:text-black transition-colors duration-300 ease-in-out">
                Dashboard
              </p>
            </li>
          </Link>

          <Link
            to="/mechanic-tasks"
            className="flex flex-row gap-5 items-center w-full"
          >
            <li className="py-5 w-full px-5 flex flex-row gap-5 items-center rounded-2xl cursor-pointer hover:bg-yellow-300 group transition-colors duration-300 ease-in-out">
              <i className="fa-solid fa-wrench text-yellow-300 group-hover:text-black transition-colors duration-300 ease-in-out"></i>
              <p className="group-hover:text-black transition-colors duration-300 ease-in-out">
                Tasks
              </p>
            </li>
          </Link>
        </ul>
        <button
          onClick={handleLogout}
          className="text-black flex flex-row gap-5 items-center absolute bottom-10 bg-yellow-300 py-5 px-10 cursor-pointer rounded-2xl hover:bg-yellow-400 transition-colors"
        >
          <i className="fa-solid fa-arrow-right-from-bracket"></i>
          <h1 className="font-bold">Logout</h1>
        </button>
      </div>
    </aside>
  );
};

export default MechanicSidebar;


