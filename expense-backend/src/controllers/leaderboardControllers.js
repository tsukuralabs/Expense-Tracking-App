const { Sequelize } = require("sequelize");
const User = require("../models/userModels");
const Expense = require("../models/expenseModels");

const getLeaderboard = async (req, res) => {
  try {
    // 1. Define the aggregation logic
    const leaderboard = await User.findAll({
      attributes: [
        "id",
        "username",
        [
          Sequelize.fn(
            "COALESCE",
            Sequelize.fn("SUM", Sequelize.col("Expenses.amount")),
            0,
          ),
          'total_spent',
        ],
      ],
      include: [
        {
          model: Expense,
          attributes: [],
          required: false, // LEFT JOIN: keep users with 0 expense
        },
      ],
      group: ["User.id", "User.username"],
      order: [
        [Sequelize.literal("total_spent"), "DESC"],
        ["username", "ASC"],
      ],
      limit: 10,
      subQuery: false, // Prevents Sequelize from putting LIMIT in a subquery before JOIN/GROUP BY
      raw: true,
    });

    const formattedLeaderboard = leaderboard.map((entry, index) => ({
      rank: index + 1,
      userId: entry.id,
      username: entry.username,
      totalSpent: Number(entry.total_spent),
    }));

    return res.status(200).json({
      success: true,
      data: formattedLeaderboard,
    });
  } catch (error) {
    console.error("Error fetching leaderboard:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load leaderboard",
    });
  }
};

module.exports = {
  getLeaderboard,
};

// SELECT
//     u.id,
//     u.username,
//     COALESCE(SUM(e.amount), 0) AS total_spent
// FROM
//     users u
// LEFT JOIN
//     expenses e ON u.id = e.userId
// GROUP BY
//     u.id, u.username
// ORDER BY
//     total_spent DESC, u.username ASC
// LIMIT 10;
