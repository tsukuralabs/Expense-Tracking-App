const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Order = sequelize.define(
  "Order",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      allowNull: false,
      primaryKey: true,
    },
    paymentId: {
      type: DataTypes.STRING,
      allowNull: true, // Null initially until Cashfree processes the payment
    },
    paymentMethod: {
      type: DataTypes.STRING,
      allowNull: true, // e.g., "upi", "card", "netbanking" (filled after payment)
    },
    paymentStatus: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "PENDING", // Good practice: starts as PENDING before webhook/verification
    },
    paymentMsg: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    orderId: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true, // Cashfree's unique order_id
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2), // Best practice for currency (up to 99,999,999.99)
      allowNull: false,
    },
  },
  {
    tableName: "orders",
    timestamps: true,
  },
);

module.exports = Order;
