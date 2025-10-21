// === Import Dependencies ===
import React, { useEffect, useState } from "react";
import axios from "axios";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";

/*
|--------------------------------------------------------------------------
| jina_ya_nini Frontend - React + PayPal Integration
|--------------------------------------------------------------------------
| This component:
|   1️⃣ Fetches the PayPal Client ID from our backend
|   2️⃣ Loads PayPal's JavaScript SDK dynamically
|   3️⃣ Creates and captures orders using our backend routes
|--------------------------------------------------------------------------
*/

function App() {
  // Store PayPal Client ID (fetched from backend)
  const [clientId, setClientId] = useState(null);

  // Flag to track when the SDK is ready
  const [sdkReady, setSdkReady] = useState(false);

  /*
  |--------------------------------------------------------------------------
  | 🧠 1️⃣ Load the PayPal Client ID from the backend
  |--------------------------------------------------------------------------
  | When the app starts, React calls this function once (useEffect runs on mount).
  | It sends a GET request to our backend to fetch the PayPal Client ID securely.
  */
  useEffect(() => {
    const fetchClientId = async () => {
      try {
        const { data } = await axios.get("/api/config/paypal");
        setClientId(data.clientId); // Store the ID for use below
        setSdkReady(true); // Mark the SDK as ready to load
      } catch (error) {
        console.error("Error loading PayPal Client ID:", error);
      }
    };

    fetchClientId();
  }, []);

  /*
  |--------------------------------------------------------------------------
  | 🧾 2️⃣ Create an Order (before payment)
  |--------------------------------------------------------------------------
  | This tells PayPal how much we want to charge.
  | It sends a POST request to our backend route /api/orders.
  | The backend then creates a new PayPal order and returns its ID.
  */
  const createOrder = async () => {
    try {
      const { data } = await axios.post("/api/orders", { total: "10.00" }); // Amount in USD
      return data.id; // Return order ID to PayPal Buttons
    } catch (error) {
      console.error("Error creating order:", error);
      alert("Error creating PayPal order.");
    }
  };

  /*
  |--------------------------------------------------------------------------
  | 💰 3️⃣ Capture the Order (after user approves)
  |--------------------------------------------------------------------------
  | Once the user confirms payment, PayPal sends us an orderID.
  | We send that to our backend’s /api/orders/:orderId/capture route.
  | This finalizes (captures) the payment.
  */
  const onApprove = async (data) => {
    try {
      const res = await axios.post(`/api/orders/${data.orderID}/capture`);
      console.log("✅ Payment successful:", res.data);
      alert("✅ Payment successful!");
    } catch (error) {
      console.error("Error capturing payment:", error);
      alert("Payment failed.");
    }
  };

  /*
  |--------------------------------------------------------------------------
  | 💻 4️⃣ UI and PayPal Button Rendering
  |--------------------------------------------------------------------------
  | If the SDK isn’t ready yet, show a loading message.
  | Once ready, render PayPal buttons using the SDK.
  */
  if (!sdkReady || !clientId) {
    return <h3 style={{ textAlign: "center" }}>Loading PayPal...</h3>;
  }

  return (
    <div style={{ textAlign: "center", marginTop: "100px" }}>
      <h2>💳 jina_ya_nini Checkout</h2>
      <p>
        Amount: <strong>$10.00</strong>
      </p>

      {/* PayPal provider wraps our buttons and loads the SDK */}
      <PayPalScriptProvider options={{ "client-id": clientId }}>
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