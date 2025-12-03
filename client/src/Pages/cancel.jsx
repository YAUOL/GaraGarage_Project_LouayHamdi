import { useNavigate } from "react-router-dom";

export default function Cancel() {
  const navigate = useNavigate();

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
      <h1 style={{ fontSize: "32px", marginBottom: "20px" }}>
        Payment Cancelled <i class="fa-solid fa-circle-xmark" className="fa-solid fa-circle-xmark text-red-500 w-[25px]"></i>
      </h1>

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
