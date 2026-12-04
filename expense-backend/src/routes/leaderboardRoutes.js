const express = require("express");
const { getUserLeaderboard } = require("../controllers/leaderboardControllers");
const router = express.Router();

router.get("/premium/showLeaderboard", getUserLeaderboard);

module.exports = router;