const crypto = require("crypto");
const axios = require("axios");

const BASE = "https://api.flutterwave.com/v3";

const authHeaders = () => ({
  Authorization: `Bearer ${process.env.FLW_SECRET_KEY}`,
  "Content-Type": "application/json",
});

// amountNaira is a whole number of naira. Returns the hosted checkout link.
async function initializeTransaction({ amountNaira, email, name, reference, description, redirectUrl }) {
  const { data } = await axios.post(
    BASE + "/payments",
    {
      tx_ref: reference,
      amount: amountNaira,
      currency: "NGN",
      redirect_url: redirectUrl,
      customer: { email, name: name || "Customer" },
      customizations: { title: "Danmus SMS", description: description || "Wallet funding" },
    },
    { headers: authHeaders(), timeout: 20000 }
  );
  const link = data && data.data && data.data.link;
  if (!link) throw new Error("Flutterwave did not return a checkout link");
  return link;
}

// Looks the payment up by OUR reference (tx_ref).
// Returns { status, currency, amountKobo }. status is uppercase, e.g. "SUCCESSFUL".
// "NOT_FOUND" means Flutterwave has no record yet (customer has not paid).
async function verifyTransaction(reference) {
  try {
    const { data } = await axios.get(BASE + "/transactions/verify_by_reference", {
      params: { tx_ref: reference },
      headers: authHeaders(),
      timeout: 20000,
    });
    const d = (data && data.data) || {};
    return {
      status: String(d.status || "").toUpperCase(),
      currency: String(d.currency || "").toUpperCase(),
      amountKobo: Math.round(Number(d.amount) * 100),
    };
  } catch (err) {
    if (err.response && (err.response.status === 404 || err.response.status === 400)) {
      console.log("FLUTTERWAVE VERIFY no record yet:", reference, err.response.data && err.response.data.message);
      return { status: "NOT_FOUND", currency: "", amountKobo: 0 };
    }
    throw err;
  }
}

// Flutterwave sends your "secret hash" (set in their dashboard) in the
// "verif-hash" header. It must match FLW_SECRET_HASH exactly.
function isValidWebhookSignature(headerValue) {
  const secretHash = process.env.FLW_SECRET_HASH;
  if (!headerValue || !secretHash) return false;
  const a = Buffer.from(String(secretHash));
  const b = Buffer.from(String(headerValue).trim());
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

module.exports = { initializeTransaction, verifyTransaction, isValidWebhookSignature };