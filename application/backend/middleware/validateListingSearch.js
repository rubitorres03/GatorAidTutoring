function validateListingSearch(req, res, next) {
    const allowedParams = ["search", "category"];

    const invalidParams = Object.keys(req.query).filter(
        (param) => !allowedParams.includes(param)
    );

    if (invalidParams.length > 0) {
        return res.status(400).json({
            error: "Unsupported query parameters.",
            invalidParams
        });
    }

    const { search, category } = req.query;

    if (
        (search !== undefined && typeof search !== "string") ||
        (category !== undefined && typeof category !== "string")
    ) {
        return res.status(400).json({
            error: "Search and category must be strings."
        });
    }

    next();
}

module.exports = {
    validateListingSearch
};
