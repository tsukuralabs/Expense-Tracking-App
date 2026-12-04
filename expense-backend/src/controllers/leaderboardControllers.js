const User = require("../models/userModels");

const getUserLeaderboard = async (req, res) => {
  try {
    // 1. Define the aggregation logic
    const leaderboard = await User.findAll({
      attributes: [
        "id",
        "username",
        "totalExpense",
      ],
      order: [
        ["totalExpense", "DESC"],
        ["username", "ASC"],
      ],
      limit: 10,
      raw: true, // for simple lightweight JS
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
  getUserLeaderboard,
};