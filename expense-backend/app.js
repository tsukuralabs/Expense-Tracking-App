const express = require("express");
const cors = require('cors');
const expenseRouter = require('./src/routes/expenseRoutes');
const userRouter = require('./src/routes/userRoutes');
const authRouter = require('./src/routes/authRoutes');
const paymentRouter = require('./src/routes/paymentRoutes');
const leaderboardRouter = require('./src/routes/leaderboardRoutes');
const geminiRouter = require("./src/routes/geminiRoutes");
const passwordRouter = require('./src/routes/passwordRoutes');

const app = express();

app.use(cors());

const cookieParser = require("cookie-parser");

app.use(express.json());
app.use(cookieParser());

app.get("/", (req, res) => {
    res.json({ message: "Welcome to Expense Tracker API!", success: true });
});

app.use("/", userRouter);
app.use("/", expenseRouter);
app.use("/", authRouter);
app.use("/", paymentRouter);
app.use("/", leaderboardRouter);
app.use("/", geminiRouter);
app.use("/", passwordRouter);

app.use((req, res) => {
    res.status(404).json({ message: "404 - Route Not Found" });
});

module.exports = app;