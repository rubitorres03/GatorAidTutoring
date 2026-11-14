function validateListingSearch(req, res, next) {
    const allowedParams = ["search", "course"];

    const invalidParams = Object.keys(req.query).filter(
        (param) => !allowedParams.includes(param)
    );

    if (invalidParams.length > 0) {
        return res.status(400).json({
            error: "Unsupported query parameters.",
            invalidParams
        });
    }

    const { search, course } = req.query;

    if (
        (search !== undefined && typeof search !== "string") ||
        (course !== undefined && typeof course !== "string")
    ) {
        return res.status(400).json({
            error: "Search and course must be strings."
        });
    }

    next();
}

module.exports = {
    validateListingSearch
};
