function validateListingSearch(req, res, next) {
    const allowedParams = ["search", "course", "department", "modality", "availability"];

    const invalidParams = Object.keys(req.query).filter(
        (param) => !allowedParams.includes(param)
    );

    if (invalidParams.length > 0) {
        return res.status(400).json({
            error: "Unsupported query parameters.",
            invalidParams
        });
    }

    const { search, course, department, modality, availability } = req.query;

    if (
        (search !== undefined && typeof search !== "string") ||
        (course !== undefined && typeof course !== "string") ||
        (department !== undefined && typeof department !== "string") ||
        (modality !== undefined && typeof modality !== "string") ||
        (availability !== undefined && typeof availability !== "string")
    ) {
        return res.status(400).json({
            error: "Search filters must be strings."
        });
    }

    const validModalities = ["", "Online", "In Person", "Both"];
    const validDays = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    if ((department && department.length > 100) ||
        (modality !== undefined && !validModalities.includes(modality)) ||
        (availability !== undefined && !validDays.includes(availability))) {
        return res.status(400).json({ error: "Invalid search filter value." });
    }

    next();
}

module.exports = {
    validateListingSearch
};
