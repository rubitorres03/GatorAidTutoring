function notFoundHandler(req, res) {
    res.status(404).json({
        error: "Endpoint not found."
    });
}

function errorHandler(err, req, res, next) {
    console.error(err);

    // express.json() could not parse the body. The parser's own message
    // describes its internals, so the client gets a plain one instead.
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ error: "Request body must be valid JSON." });
    }

    const status = err.status || err.statusCode;
    const statusCode =
        Number.isInteger(status) && status >= 400 && status < 600
            ? status
            : 500;
    // http 500: return a generic msg instead of sending stack or db details to client
    res.status(statusCode).json({
        error: statusCode === 500
            ? "Internal server error."
            : err.message || "Request failed."
    });
}

module.exports = {
    notFoundHandler,
    errorHandler
};
