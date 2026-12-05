const express = require("express");
const router = express.Router();
const { addExpense, getExpenses, deleteExpense, updateExpense } = require("../controllers/expenseControllers");
// const { userAuth } = require('../middlewares/authMiddleware');


router.post("/expense", addExpense);
router.get("/expense", getExpenses);
router.put("/expense/:id", updateExpense);
router.delete("/expense/:id", deleteExpense);

module.exports = router;
