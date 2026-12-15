// Search filters may hold several values separated by commas, for example
// department=Mathematics,Physics. Values in one filter are alternatives.
function splitFilterList(value) {
    if (typeof value !== "string") return [];

    return value
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item !== "");
}

const VALID_MODALITIES = ["Online", "In Person", "Both"];
const VALID_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const DEPARTMENT_MAX = 100;
const SEARCH_MAX = 40;
const SEARCH_PARAMS = ["search", "course", "department", "modality", "availability"];

// Checks the query of a search endpoint: only known params, each given once
// as a string, and every listed filter value allowed.
function validateSearchQuery(req, res, next) {
    const invalidParams = Object.keys(req.query).filter(
        (param) => !SEARCH_PARAMS.includes(param)
    );

    if (invalidParams.length > 0) {
        return res.status(400).json({
            error: "Unsupported query parameters.",
            invalidParams
        });
    }

    // A param repeated in the URL arrives as an array, not a string
    const notStrings = SEARCH_PARAMS.some(
        (param) => req.query[param] !== undefined && typeof req.query[param] !== "string"
    );

    if (notStrings) {
        return res.status(400).json({
            error: "Search filters must be strings."
        });
    }

    const { search, department, modality, availability } = req.query;

    if (search !== undefined && search.trim().length > SEARCH_MAX) {
        return res.status(400).json({
            error: `Search text must be ${SEARCH_MAX} characters or fewer.`
        });
    }
    if (
        splitFilterList(department).some((value) => value.length > DEPARTMENT_MAX) ||
        splitFilterList(modality).some((value) => !VALID_MODALITIES.includes(value)) ||
        splitFilterList(availability).some((value) => !VALID_DAYS.includes(value))
    ) {
        return res.status(400).json({ error: "Invalid search filter value." });
    }

    next();
}

module.exports = {
    splitFilterList,
    validateListingSearch: validateSearchQuery,
    validateTutorSearch: validateSearchQuery
};
