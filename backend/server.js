// === Import Dependencies ===
import express from "express";
import axios from "axios";
import dotenv from "dotenv";
import cors from "cors";

// Load environment variables from .env (for PayPal credentials)
dotenv.config();

// Create an Express app
const app = express();

// Parse incoming JSON requests
app.use(express.json());

// Allow cross-origin requests (React ↔ Node)
app.use(cors());

/*
|--------------------------------------------------------------------------
| 1️⃣ CREATE AN ORDER
|--------------------------------------------------------------------------
| Endpoint: POST /api/orders
|
| What it does:
|   - Receives the total amount from frontend
|   - Requests a new OAuth access token from PayPal
|   - Creates a PayPal order with the specified amount
|   - Sends the order ID and details back to the frontend
|--------------------------------------------------------------------------
*/
app.post("/api/orders", async (req, res) => {
  const { total } = req.body; // Amount to charge (e.g. "10.00")

  try {
    // === STEP 1: Get an access token from PayPal ===
    const tokenResponse = await axios({
      url: `${process.env.PAYPAL_API}/v1/oauth2/token`,
      method: "post",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      auth: {
        username: process.env.PAYPAL_CLIENT_ID,
        password: process.env.PAYPAL_CLIENT_SECRET,
      },
      params: {
        grant_type: "client_credentials", // Required to obtain OAuth token
      },
    });

    const accessToken = tokenResponse.data.access_token; // Save token for next request

    // === STEP 2: Create a PayPal order ===
    const orderResponse = await axios.post(
      `${process.env.PAYPAL_API}/v2/checkout/orders`,
      {
        intent: "CAPTURE", // Captures payment immediately
        purchase_units: [
          {
            amount: {
              currency_code: "USD",
              value: total, // The amount sent from frontend
            },
          },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`, // Authenticate using token
        },
      }
    );

    // Send PayPal order details back to frontend
    res.json(orderResponse.data);
  } catch (error) {
    console.error("Error creating PayPal order:", error.message);
    res.status(500).json({ message: "Failed to create PayPal order" });
  }
});

/*
|--------------------------------------------------------------------------
| 2️⃣ CAPTURE AN ORDER
|--------------------------------------------------------------------------
| Endpoint: POST /api/orders/:orderId/capture
|
| What it does:
|   - Receives orderId from frontend
|   - Requests a new access token (short-lived)
|   - Calls PayPal API to capture (finalize) the order
|   - Sends the full capture details (payer info, transaction ID, etc.) back
|--------------------------------------------------------------------------
*/
app.post("/api/orders/:orderId/capture", async (req, res) => {
  const { orderId } = req.params; // Get orderId from URL

  try {
    // === STEP 1: Get a new access token ===
    const tokenResponse = await axios({
      url: `${process.env.PAYPAL_API}/v1/oauth2/token`,
      method: "post",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      auth: {
        username: process.env.PAYPAL_CLIENT_ID,
        password: process.env.PAYPAL_CLIENT_SECRET,
      },
      params: {
        grant_type: "client_credentials",
      },
    });

    const accessToken = tokenResponse.data.access_token;

    // === STEP 2: Capture the payment ===
    const captureResponse = await axios.post(
      `${process.env.PAYPAL_API}/v2/checkout/orders/${orderId}/capture`,
      {},
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    // Send capture details back to frontend
    res.json(captureResponse.data);
  } catch (error) {
    console.error("Error capturing PayPal order:", error.message);
    res.status(500).json({ message: "Failed to capture PayPal order" });
  }
});

/*
|--------------------------------------------------------------------------
| 3️⃣ PROVIDE PAYPAL CLIENT ID
|--------------------------------------------------------------------------
| Endpoint: GET /api/config/paypal
|
| What it does:
|   - Returns the PayPal Client ID to the frontend
|   - This is safer than hardcoding it in React
|--------------------------------------------------------------------------
*/
app.get("/api/config/paypal", (req, res) => {
  res.send({ clientId: process.env.PAYPAL_CLIENT_ID });
});

/*
|--------------------------------------------------------------------------
| 4️⃣ START THE SERVER
|--------------------------------------------------------------------------
| Starts the Express server on the port specified in .env or defaults to 5000.
|--------------------------------------------------------------------------
*/
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));