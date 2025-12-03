import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";

const MechanicAuth = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const backendUrl =
    import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${backendUrl}/api/mechanic/login`, {
        email,
        password,
      });

      if (response.data.success) {
        localStorage.setItem(
          "mechanic",
          JSON.stringify(response.data.mechanic)
        );
        localStorage.setItem("mechanicId", response.data.mechanic._id);

        toast.success("Login successful!");
        navigate("/mechanic-dashboard");
      }
    } catch (error) {
      console.error("Login error:", error);
      toast.error(error.response?.data?.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#0f0f0f",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: "20px",
      }}
    >
      <div style={{ width: "100%", maxWidth: "450px" }}>
        <h1
          style={{
            textAlign: "center",
            color: "#FFDE01",
            marginBottom: "30px",
            fontSize: "24px",
            fontWeight: "bold",
          }}
        >
          <img src="/logo.png" alt="Logo" className="w-70 block mx-auto" />
        </h1>

        <div
          style={{
            backgroundColor: "#1a1a1a",
            borderRadius: "12px",
            padding: "30px",
          }}
        >
          <h2
            style={{
              color: "#fff",
              textAlign: "center",
              marginBottom: "30px",
              fontSize: "20px",
              fontWeight: "bold",
            }}
          >
            Login to your account
          </h2>

          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: "20px" }}>
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{
                  width: "100%",
                  padding: "12px",
                  backgroundColor: "#0f0f0f",
                  border: "1px solid #333",
                  borderRadius: "8px",
                  color: "#fff",
                  fontSize: "14px",
                }}
              />
            </div>

            <div style={{ marginBottom: "20px", position: "relative" }}>
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{
                  width: "100%",
                  padding: "12px",
                  paddingRight: "40px",
                  backgroundColor: "#0f0f0f",
                  border: "1px solid #333",
                  borderRadius: "8px",
                  color: "#fff",
                  fontSize: "14px",
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: "absolute",
                  right: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  color: "#999",
                  cursor: "pointer",
                  fontSize: "18px",
                }}
              >
                {showPassword ? (
                  <i className="fa-solid fa-eye-slash"></i>
                ) : (
                  <i className="fa-solid fa-eye"></i>
                )}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                padding: "12px",
                backgroundColor: "#FFDE01",
                color: "#000",
                border: "none",
                borderRadius: "8px",
                fontSize: "16px",
                fontWeight: "bold",
                cursor: loading ? "not-allowed" : "pointer",
                opacity: loading ? 0.6 : 1,
              }}
            >
              {loading ? "Signing in..." : "Sign in with email"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default MechanicAuth;
