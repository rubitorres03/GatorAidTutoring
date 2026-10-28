const express = require("express");
const cors = require("cors");
const listingRoutes = require("./routes/listingRoutes"); // import router from listingRoutes.js
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/listings", listingRoutes); // mounting the router

app.get("/api/test", (req, res) => {
    res.json({ message: "Backend is connected!" });
});

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = 3000;

if (require.main === module) { // checks if server.js is being executed directly
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}

module.exports = app;