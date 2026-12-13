const {
    listCourses,
    listTags,
} = require("../repositories/courseTagCatalogRepository");
const { SESSION_MODALITIES } = require("./validation");

// Every course, tag and session modality a form can offer. Used by the
// tutor profile form and by the account profile and registration forms.
async function getProfileOptions() {
    const [courses, tags] = await Promise.all([listCourses(), listTags()]);

    return {
        courses,
        tags,
        modalities: [...SESSION_MODALITIES],
    };
}

module.exports = { getProfileOptions };
