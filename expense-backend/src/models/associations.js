const User = require("./userModels");
const Expense = require("./expenseModels");
const Order = require("./orderModels");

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

module.exports = {
  User,
  Expense,
  Order,
};
