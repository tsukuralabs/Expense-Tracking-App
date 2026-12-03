const express = require('express');
const paymentRouter = express.Router();

const { initiatePayment, verifyPayment } = require("../controllers/paymentControllers");

paymentRouter.post("/payment/initiate", initiatePayment);

paymentRouter.get("/payment/verify/:orderId", verifyPayment);

module.exports = paymentRouter;
