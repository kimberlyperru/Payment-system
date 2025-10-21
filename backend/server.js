// === Import Dependencies ===
import express from "express";
import axios from "axios";
import dotenv from "dotenv";

// Load environment variables from .env file
dotenv.config();

// Create an Express app
const app = express();

// Let Express automatically parse JSON request bodies
app.use(express.json());

/*
|--------------------------------------------------------------------------
| 1️⃣ CREATE AN ORDER (Called when a user clicks "Pay with PayPal")
|--------------------------------------------------------------------------
| This route tells PayPal how much we want to charge the user.
| It returns an "order ID" that the frontend uses to render the PayPal button.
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
        // These are your PayPal credentials (from .env)
        username: process.env.PAYPAL_CLIENT_ID,
        password: process.env.PAYPAL_CLIENT_SECRET,
      },
      params: {
        grant_type: "client_credentials", // Required by PayPal
      },
    });

    // Save the token (used to authenticate the next request)
    const accessToken = tokenResponse.data.access_token;

    // === STEP 2: Create a PayPal order ===
    const orderResponse = await axios.post(
      `${process.env.PAYPAL_API}/v2/checkout/orders`,
      {
        intent: "CAPTURE", // We'll charge the user immediately after payment approval
        purchase_units: [
          {
            amount: {
              currency_code: "USD",
              value: total, // The amount to charge (from frontend)
            },
          },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`, // Use the token from above
        },
      }
    );

    // Send the order info (including ID) back to frontend
    res.json(orderResponse.data);
  } catch (error) {
    console.error("Error creating PayPal order:", error.message);
    res.status(500).json({ message: "Failed to create PayPal order" });
  }
});

/*
|--------------------------------------------------------------------------
| 2️⃣ CAPTURE AN ORDER (Called after the user approves payment)
|--------------------------------------------------------------------------
| This route finalizes the transaction (actually takes the money).
| The frontend sends us the orderId returned from PayPal.
*/
app.post("/api/orders/:orderId/capture", async (req, res) => {
  const { orderId } = req.params;

  try {
    // === STEP 1: Get a new access token again (short-lived tokens) ===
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

    // === STEP 2: Capture the payment for the given order ===
    const captureResponse = await axios.post(
      `${process.env.PAYPAL_API}/v2/checkout/orders/${orderId}/capture`,
      {},
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    // Send capture details (success info) back to frontend
    res.json(captureResponse.data);
  } catch (error) {
    console.error("Error capturing PayPal order:", error.message);
    res.status(500).json({ message: "Failed to capture PayPal order" });
  }
});

/*
|--------------------------------------------------------------------------
| 3️⃣ START THE SERVER
|--------------------------------------------------------------------------
*/
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));