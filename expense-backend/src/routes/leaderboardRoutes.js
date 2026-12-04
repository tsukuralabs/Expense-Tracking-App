const express = require("express");
const { getLeaderboard } = require("../controllers/leaderboardControllers");
const router = express.Router();

router.get("/premium/showLeaderboard", getLeaderboard);

module.exports = router;