const User = require("./userModels");
const Expense = require("./expenseModels");
const Order = require("./orderModels");
const ForgotPassword = require("./forgotPasswordModels");

// User -> Expenses
User.hasMany(Expense, {
  foreignKey: "userId",
  onDelete: "CASCADE",
});

Expense.belongsTo(User, {
  foreignKey: "userId",
});

// User -> Orders
User.hasMany(Order, {
  foreignKey: "userId",
  onDelete: "CASCADE",
});

Order.belongsTo(User, {
  foreignKey: "userId",
});

// User -> ForgotPassword
User.hasMany(ForgotPassword, {
  foreignKey: "userId",
  as: "forgotPasswordRequests",
  onDelete: "CASCADE",
});

ForgotPassword.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
});


module.exports = {
  User,
  Expense,
  Order,
  ForgotPassword,
};
