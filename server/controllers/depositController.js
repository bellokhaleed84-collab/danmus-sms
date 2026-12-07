const squadController = require("./squadController");
const monnifyController = require("./monnifyController");
const flutterwaveController = require("./flutterwaveController");

// Starts a wallet deposit with whichever provider the admin has switched on
// (Payment Settings page). The depositGate middleware has already checked
// that deposits are not paused and put the settings on req.paymentSettings.
const initialize = (req, res) => {
  const provider = req.paymentSettings && req.paymentSettings.activeProvider;

  if (provider === "flutterwave") return flutterwaveController.initialize(req, res);
  if (provider === "monnify") return monnifyController.initialize(req, res);

  // Squad is the default (and the fallback for any old/unknown value).
  return squadController.initialize(req, res);
};

module.exports = { initialize };