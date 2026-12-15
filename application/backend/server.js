const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const { requireAuth } = require("./middleware/requireAuth");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const tutorProfileRoutes = require("./routes/tutorProfileRoutes");
const listingRoutes = require("./routes/listingRoutes");
const accountRoutes = require("./routes/accountRoutes");
const availabilityRoutes = require("./routes/availabilityRoutes");
const tutorRoutes = require("./routes/tutorRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const { studentRouter, tutorRouter } = require("./routes/apptRoutes");
const messageRoutes = require("./routes/messageRoutes");
const { getMyListingsController } = require("./controllers/listingController");

const app = express();
app.set("trust proxy", 1);
const allowedOrigins = new Set(
    (process.env.CORS_ORIGINS ||
        "http://localhost:5173,http://127.0.0.1:5173")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean)
);

app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
            return callback(null, true);
        }

        return callback(null, false);
    },
    credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

app.use("/api/listings", listingRoutes);
app.use("/api", accountRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/me/tutor-profile", tutorProfileRoutes);
app.use("/api/me/availability", availabilityRoutes);
app.use("/api/tutors", tutorRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/me/appointments", studentRouter);
app.use("/api/me/tutor-appointments", tutorRouter);
app.use("/api/messages", messageRoutes);

app.get("/api/test", (req, res) => {
    res.json({ message: "Backend is connected!" });
});
// the listings route mounts on /api/listings and we want this url so this is here as
// an exception. it's ugly i know 
app.get("/api/me/listings", requireAuth, getMyListingsController);

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = 3000;

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}

module.exports = app;