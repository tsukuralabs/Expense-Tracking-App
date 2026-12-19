const express = require("express");
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
// const compression = require('compression');
const morgan = require('morgan');

const expenseRouter = require('./src/routes/expenseRoutes');
const userRouter = require('./src/routes/userRoutes');
const authRouter = require('./src/routes/authRoutes');
const paymentRouter = require('./src/routes/paymentRoutes');
const leaderboardRouter = require('./src/routes/leaderboardRoutes');
const geminiRouter = require("./src/routes/geminiRoutes");
const passwordRouter = require('./src/routes/passwordRoutes');
const pdfRouter = require('./src/routes/pdfRoutes');
const platformOrderRouter = require('./src/routes/platformOrderRoutes');

const app = express();

// create a write stream (in append mode)
const accessLogStream = fs.createWriteStream(path.join(__dirname, 'access.log'), { flags: 'a' })

app.use(cors());
app.use(helmet());
// app.use(compression());
app.use(morgan('combined', { stream: accessLogStream }));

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
app.use("/", pdfRouter);
app.use("/", platformOrderRouter);

app.use((req, res) => {
    res.status(404).json({ message: "404 - Route Not Found" });
});

module.exports = app;