function notFoundHandler(req, res) {
    res.status(404).json({
        error: "Endpoint not found."
    });
}

function errorHandler(err, req, res, next) {
    console.error(err);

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
