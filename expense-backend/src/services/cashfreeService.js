const { Cashfree, CFEnvironment } = require("cashfree-pg");

const cashfree = new Cashfree(
  CFEnvironment.SANDBOX,
  "TEST430329ae80e0f32e41a393d78b923034",
  "TESTaf195616268bd6202eeb3bf8dc458956e7192a85",
);

const createOrder = async (
  orderId,
  orderAmount,
  orderCurrency = "INR",
  customerId,
  customerPhone,
  returnUrl,
) => {
  try {
    // 1 hour from now
    const expiryDate = new Date(Date.now() + 60 * 60 * 1000);
    const formattedExpiryDate = expiryDate.toISOString();
    const baseReturnUrl =
      returnUrl || process.env.FRONTEND_URL || "http://127.0.0.1:5501";
    const separator = baseReturnUrl.includes("?") ? "&" : "?";

    const request = {
      order_amount: orderAmount,
      order_currency: orderCurrency,
      //   order_id: "devstudio_7534272507604819690",
      order_id: orderId,
      customer_details: {
        // customer_id: "devstudio_user",
        // customer_phone: "9876543210",
        customer_id: customerId,
        customer_phone: customerPhone,
      },
      order_meta: {
        // return_url:
        //   "https://www.cashfree.com/devstudio/preview/pg/web/checkout?order_id={order_id}",
        return_url: `${baseReturnUrl}${separator}order_id=${orderId}`,
        payment_methods: "cc, dc, upi, nb",
      },
      order_expiry_time: formattedExpiryDate,
    };

    const response = await cashfree.PGCreateOrder(request);
    // console.log("Order created successfully:", response.data);
    return response.data.payment_session_id;
  } catch (error) {
    console.error(
      "Error creating order:",
      error.response?.data?.message || error.message,
    );
    throw error;
  }
};

const getPaymentStatus = async (orderId) => {
  try {
    const response = await cashfree.PGOrderFetchPayments(orderId);
    // console.log("PGOrderFetchPayments response", response.data);

    let getOrderResponse = response.data;
    // console.log('getOrderResponse', getOrderResponse);

    let orderStatus;

    if (
      getOrderResponse.filter(
        (transaction) => transaction.payment_status === "SUCCESS",
      ).length > 0
    ) {
      orderStatus = "SUCCESS";
    } else if (
      getOrderResponse.filter(
        (transaction) => transaction.payment_status === "PENDING",
      ).length > 0
    ) {
      orderStatus = "PENDING";
    } else if (getOrderResponse.length > 0) {
      orderStatus = "FAILED";
    } else {
      const orderResponse = await cashfree.PGFetchOrder(orderId);
      const cfOrderStatus = orderResponse.data?.order_status;
      if (cfOrderStatus === "PAID") {
        orderStatus = "SUCCESS";
      } else if (cfOrderStatus === "ACTIVE") {
        orderStatus = "PENDING";
      } else {
        orderStatus = "FAILED";
      }
    }

    return {
      orderStatus,
      transactions: getOrderResponse,
    };
  } catch (err) {
    console.error(
      "Error fetching payment status:",
      err.response?.data?.message || err.message,
    );
    throw err;
  }
};

module.exports = {
  createOrder,
  getPaymentStatus,
};
