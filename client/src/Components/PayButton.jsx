import { loadStripe } from "@stripe/stripe-js";
import axios from "axios";
import { useAuth } from "@clerk/clerk-react";

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

export default function PayButton({ reservationId, price , ps }) {
  const { getToken } = useAuth();
  const handleCheckout = async () => {
    try {
      const token = await getToken();
      if (!token) return;
      const stripe = await stripePromise;

      const response = await axios.post(
        `${
          import.meta.env.VITE_BACKEND_URL
        }/api/Reservation/${reservationId}/checkout`,
        {}, // EMPTY BODY
        {
          headers: {
            Authorization: `Bearer ${token}`,
          }
        }
      );

      window.location.href = response.data.url; // Redirect to Stripe Checkout
    } catch (error) {
      console.error("Checkout error:", error);
    }
  };

  return (
    <button
      onClick={handleCheckout}
      disabled={price === 0}
      className={`${ps == "paid" ? 'hidden' : 'block' } bg-green-600 text-white px-6 py-2 font-bold cursor-pointer rounded hover:bg-green-700 transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed disabled:opacity-50`}
    >
      Pay Now
    </button>
  );
}
