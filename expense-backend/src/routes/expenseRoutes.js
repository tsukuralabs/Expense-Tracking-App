const express = require("express");
const router = express.Router();
const { addExpense, getExpenses, deleteExpense, updateExpense } = require("../controllers/expenseControllers");
const { userAuth } = require("../middlewares/authMiddleware");


router.post("/expense", userAuth, addExpense);
router.get("/expense", userAuth, getExpenses);
router.put("/expense/:id", userAuth, updateExpense);
router.delete("/expense/:id", userAuth, deleteExpense);

module.exports = router;
