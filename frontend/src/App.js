import React from "react";
import axios from "axios";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";

/*
|--------------------------------------------------------------------------
| React + PayPal Integration
|--------------------------------------------------------------------------
| 1️⃣ We load PayPal’s JS SDK using PayPalScriptProvider.
| 2️⃣ We render PayPalButtons that call our backend to:
|     - Create an order (when payment starts)
|     - Capture the payment (after approval)
|--------------------------------------------------------------------------
*/

function App() {
  // PayPal's client ID (use sandbox ID for testing)
  const PAYPAL_CLIENT_ID = "YOUR_SANDBOX_CLIENT_ID"; // 🔁 Replace with your real one

  // 1️⃣ This function runs when user starts the checkout
  const createOrder = async () => {
    try {
      // Tell backend how much to charge (e.g. $10)
      const { data } = await axios.post("/api/orders", { total: "10.00" });

      // Return PayPal order ID (so PayPal knows what to show)
      return data.id;
    } catch (error) {
      console.error("Error creating order:", error);
      alert("Something went wrong creating the order.");
    }
  };

  // 2️⃣ This runs when PayPal approves the payment
  const onApprove = async (data) => {
    try {
      // Capture payment through our backend
      const res = await axios.post(`/api/orders/${data.orderID}/capture`);
      console.log("Payment successful!", res.data);
      alert("✅ Payment successful! Check console for details.");
    } catch (error) {
      console.error("Error capturing order:", error);
      alert("Payment failed, please try again.");
    }
  };

  return (
    <div style={{ textAlign: "center", marginTop: "100px" }}>
      <h2>💳 PayPal Checkout Example</h2>
      <p>Amount: <strong>$10.00</strong></p>

      {/* Wrap buttons in PayPalScriptProvider */}
      <PayPalScriptProvider options={{ "client-id": PAYPAL_CLIENT_ID }}>
        <PayPalButtons
          style={{ layout: "vertical" }}
          createOrder={createOrder}
          onApprove={onApprove}
        />
      </PayPalScriptProvider>
    </div>
  );
}

export default App;