import { Navigate } from "react-router-dom";
import { useEffect, useState } from "react";

export const MechanicProtectedRoute = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const mechanicId = localStorage.getItem("mechanicId");
    const mechanic = localStorage.getItem("mechanic");
    
    if (mechanicId && mechanic) {
      setIsAuthenticated(true);
    } else {
      setIsAuthenticated(false);
    }
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#0f0f0f",
          color: "#FFDE01",
        }}
      >
        Loading...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/mechanic-auth" />;
  }

  return children;
};


