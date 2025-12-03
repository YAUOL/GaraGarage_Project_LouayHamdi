import React from "react";
import MechanicSidebar from "./MechanicSidebar";
import MechanicNavbar from "./MechanicNavbar";

const MechanicLayout = ({ children }) => {
  return (
    <div className="min-h-screen">
      <div className="flex">
        <MechanicSidebar />
        <div className="flex-1 flex flex-col">
          <MechanicNavbar />
          <main className="flex-1 overflow-y-auto">{children}</main>
        </div>
      </div>
    </div>
  );
};

export default MechanicLayout;


