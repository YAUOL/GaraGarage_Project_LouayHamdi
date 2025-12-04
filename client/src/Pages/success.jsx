import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Success() {
  const [sessionId, setSessionId] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("session_id");
    setSessionId(id);

    if (id) {
      // Call backend to verify payment securely
      import("axios").then((axios) => {
        axios.default.post(`${import.meta.env.VITE_BACKEND_URL}/api/Reservation/verify-payment`, { sessionId: id })
          .then((res) => {
            if (res.data.success) {
              console.log("Payment verified successfully");
            }
          })
          .catch((err) => {
            console.error("Payment verification failed:", err);
          });
      });
    }
  }, []);

  return (
    <div
      style={{
        backgroundColor: "#1A1A1A",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        color: "white",
        textAlign: "center",
        padding: "20px",
      }}
    >
      <h1 style={{ fontSize: "32px", marginBottom: "10px" }}>
        Payment Successful <i class="fa-solid fa-circle-check" className="fa-solid fa-circle-check text-green-500 w-[25x]"></i >
      </h1>

      <p style={{ marginBottom: "6px", fontSize: "18px" }}>
        Your session ID: <strong>{sessionId}</strong>
      </p>

      <p style={{ marginBottom: "20px", fontSize: "18px" }}>
        Your reservation is now marked as <strong>Paid</strong>.
      </p>

      <button
        onClick={() => navigate("/client-dashboard")}
        style={{
          backgroundColor: "#FFDF20",
          color: "black",
          padding: "12px 24px",
          border: "none",
          borderRadius: "8px",
          fontSize: "16px",
          cursor: "pointer",
          fontWeight: "600",
        }}
      >
        Go to Dashboard
      </button>
    </div>
  );
}
