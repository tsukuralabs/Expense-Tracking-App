const express = require("express");
const router = express.Router();

const { getUserLeaderboard } = require('../controllers/leaderboardControllers');

router.get("/premium/showLeaderboard", getUserLeaderboard);

module.exports = router;