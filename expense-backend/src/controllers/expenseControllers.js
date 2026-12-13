const sequelize = require("../config/db");
const { Expense, User } = require("../models/associations");

// Add a new expense
// POST /expenses
const addExpense = async (req, res) => {
  let t;
  try {
    const { amount, description, category, note } = req.body || {};
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    if (!amount || !description || !category || !note) {
      return res.status(400).json({
        success: false,
        message: "Please provide amount, description, category, and userId.",
      });
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid positive amount.",
      });
    }

    // Start transaction only after input validation passes
    t = await sequelize.transaction();

    // Lock and verify user first to preserve Consistency and Isolation (prevent lost updates)
    const user = await User.findByPk(userId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!user) {
      await t.rollback();

      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const expense = await Expense.create(
      {
        amount: numericAmount,
        description,
        category,
        userId,
        note,
      },
      { transaction: t },
    );

    const totalExpense = Number(
      (Number(user.totalExpense || 0) + numericAmount).toFixed(2),
    );

    await user.update({ totalExpense }, { transaction: t });

    await t.commit();

    return res.status(201).json({
      success: true,
      message: "Expense added successfully",
      expense,
    });
  } catch (error) {
    if (t && !t.finished) {
      await t.rollback();
    }

    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// Get all old expenses for the user (on page refresh)
// GET /expenses?userId=1
const getExpenses = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res
        .status(401)
        .json({ success: false, message: "Unauthorized." });
    }

    const expenses = await Expense.findAll({
      where: { userId },
      include: [
        { model: User, attributes: ["username", "currency", "isPremium"] },
      ],
      order: [
        ["date", "DESC"],
        ["createdAt", "DESC"],
      ],
    });

    return res.status(200).json({ success: true, expenses });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};

// Edit / Update an existing expense
// PUT /expenses/:id
const updateExpense = async (req, res) => {
  let t;
  try {
    const { id } = req.params;
    const { amount, description, category, date } = req.body || {};
    const userId = req.user?.id;

    if (!userId) {
      return res
        .status(401)
        .json({ success: false, message: "Unauthorized." });
    }

    let numericAmount;
    if (amount !== undefined) {
      numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid positive amount.",
        });
      }
    }

    t = await sequelize.transaction();

    // Lock user first to match addExpense and deleteExpense lock ordering and prevent deadlocks
    const user = await User.findByPk(userId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!user) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const expense = await Expense.findOne({
      where: { id, userId },
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!expense) {
      await t.rollback();
      return res
        .status(404)
        .json({ success: false, message: "Expense not found." });
    }

    const oldAmount = Number(expense.amount);
    const updatedAmount = numericAmount !== undefined ? numericAmount : oldAmount;
    const amountDiff = Number((updatedAmount - oldAmount).toFixed(2));

    if (amountDiff !== 0) {
      const totalExpense = Math.max(
        0,
        Number((Number(user.totalExpense || 0) + amountDiff).toFixed(2)),
      );
      await user.update({ totalExpense }, { transaction: t });
    }

    expense.amount = updatedAmount;
    expense.description =
      description !== undefined ? description : expense.description;
    expense.category = category !== undefined ? category : expense.category;
    expense.date = date !== undefined ? date : expense.date;

    await expense.save({ transaction: t });
    await t.commit();

    return res.status(200).json({
      success: true,
      message: "Expense updated successfully",
      expense,
    });
  } catch (error) {
    if (t && !t.finished) {
      await t.rollback();
    }

    return res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};

// Delete an expense
// DELETE /expenses/:id?userId=1
const deleteExpense = async (req, res) => {
  let t;
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res
        .status(401)
        .json({ success: false, message: "Unauthorized." });
    }

    // Start transaction after validating required parameters
    t = await sequelize.transaction();

    // Lock user first to match addExpense lock ordering and prevent lost updates
    const user = await User.findByPk(userId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!user) {
      await t.rollback();

      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const expense = await Expense.findOne({
      where: { id, userId },
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!expense) {
      await t.rollback();

      return res.status(404).json({
        success: false,
        message: "Expense not found or unauthorized.",
      });
    }

    const totalExpense = Math.max(
      0,
      Number((Number(user.totalExpense || 0) - Number(expense.amount)).toFixed(2)),
    );

    await expense.destroy({
      transaction: t,
    });

    await user.update(
      { totalExpense },
      { transaction: t },
    );

    // Commit transaction
    await t.commit();

    return res
      .status(200)
      .json({ success: true, message: "Expense deleted successfully", id });
  } catch (error) {
    if (t && !t.finished) {
      await t.rollback();
    }

    return res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};

module.exports = {
  addExpense,
  getExpenses,
  updateExpense,
  deleteExpense,
};
