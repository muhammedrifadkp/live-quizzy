const express = require("express");
const app = express();
require("dotenv").config();
const cookieParser = require("cookie-parser");
const cors = require("cors");

const routes = require("./routes/routes");
const database = require("./config/database");

const PORT = process.env.PORT || 4000;

// Database connect
database.connectToDB();

// Middleware
app.use(express.json());
app.use(cookieParser());
app.use(
	cors({
		origin: process.env.CORS_ORIGIN || "http://localhost:5173",
		credentials: true,
	})
);

// Routes
app.use("/api/v1", routes);

// Def Route
app.get("/", (req, res) => {
	return res.json({
		success: true,
		message: "Your server is up and running....",
	});
});

app.listen(PORT, () => {
	console.log(`App is running on port ${PORT}`);
});
