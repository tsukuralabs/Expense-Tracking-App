const { v4: uuidv4 } = require("uuid");
const sequelize = require("../config/db");
const { Order, User } = require("../models/associations");
const {
  createOrder,
  getPaymentStatus,
} = require("../services/cashfreeService");

// Initiate Order
const initiatePayment = async (req, res) => {
  let t;
  try {
    const {
      orderAmount,
      orderCurrency,
      customerId,
      customerPhone,
      userId,
      returnUrl,
    } = req.body || {};
    const resolvedCustomerId = req.user?.id ?? userId ?? customerId;

    if (
      !orderAmount ||
      !Number.isFinite(Number(orderAmount)) ||
      Number(orderAmount) <= 0 ||
      !resolvedCustomerId ||
      !customerPhone
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Valid orderAmount, customerId, and customerPhone are required.",
      });
    }

    const orderId = uuidv4();
    const currency = orderCurrency || "INR";

    t = await sequelize.transaction();

    const numericUserId = Number(resolvedCustomerId);
    let linkedUserId = null;
    if (Number.isInteger(numericUserId) && numericUserId > 0) {
      const existingUser = await User.findByPk(numericUserId, {
        transaction: t,
        lock: t.LOCK.SHARE,
      });
      if (existingUser) {
        linkedUserId = existingUser.id;
      }
    }

    // Save pending order in DB inside transaction; rolls back if Cashfree order creation fails
    await Order.create(
      {
        orderId,
        amount: Number(orderAmount),
        paymentStatus: "PENDING",
        userId: linkedUserId,
      },
      { transaction: t },
    );

    // Create order on Cashfree
    const paymentSessionId = await createOrder(
      orderId,
      Number(orderAmount),
      currency,
      String(resolvedCustomerId),
      String(customerPhone),
      returnUrl || req.headers.origin,
    );

    await t.commit();

    return res.status(200).json({
      success: true,
      orderId,
      paymentSessionId,
    });
  } catch (err) {
    if (t && !t.finished) {
      await t.rollback();
    }

    return res.status(err.response?.status || 500).json({
      success: false,
      message: "Failed to initiate payment",
      error: err.response?.data?.message || err.message,
    });
  }
};

// Verify Order
const verifyPayment = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findOne({ where: { orderId } });
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found in database",
      });
    }

    // If already verified as SUCCESS, return immediately
    if (order.paymentStatus === "SUCCESS") {
      return res.status(200).json({
        success: true,
        orderId,
        orderStatus: order.paymentStatus,
        isPremium: true,
      });
    }

    // Fetch live status from Cashfree
    const { orderStatus, transactions = [] } = await getPaymentStatus(orderId);
    const tx =
      transactions.find((t) => t.payment_status === orderStatus) ||
      transactions.find((t) => t.payment_status === "FAILED") ||
      transactions[0];

    order.paymentStatus = orderStatus;
    if (tx) {
      order.paymentId = tx.cf_payment_id ? String(tx.cf_payment_id) : order.paymentId;
      order.paymentMethod =
        (typeof tx.payment_method === "object" && tx.payment_method
          ? Object.keys(tx.payment_method)[0]
          : tx.payment_group) || order.paymentMethod;
      order.paymentMsg = tx.payment_message || order.paymentMsg;
    }
    await order.save();

    if (orderStatus === "SUCCESS" && order.userId) {
      await User.update({ isPremium: true }, { where: { id: order.userId } });
    }

    return res.status(200).json({
      success: true,
      orderId,
      orderStatus: order.paymentStatus,
      isPremium: order.paymentStatus === "SUCCESS",
      transactions,
    });
  } catch (err) {
    return res.status(err.response?.status || 500).json({
      success: false,
      message: "Failed to verify payment status",
      error: err.response?.data?.message || err.message,
    });
  }
};

module.exports = { initiatePayment, verifyPayment };
