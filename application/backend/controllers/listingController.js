const { searchListings, getListingById, getMyListings } = require("../services/listingService");
const { splitFilterList } = require("../middleware/validateListingSearch");
const db = require("../db");
const { findBlockedDates } = require("../repositories/listingRepository");

const SESSION_MODALITIES = ["Online", "In Person", "Both"];

async function getListings(req, res) {
    const { search = "", course = "", department = "", modality = "", availability = "" } = req.query; // extract data from query + set defaults

    // department, modality and availability may list several values, comma-separated
    const results = await searchListings(search, course, {
        department: splitFilterList(department),
        modality: splitFilterList(modality),
        availability: splitFilterList(availability),
    });

    res.status(200).json({
        search,
        course,
        department,
        modality,
        availability,
        count: results.length,
        results
    });
}

async function getListing(req, res) {
    const { id } = req.params;
    if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
        return res.status(400).json({ error: "Invalid listing ID." });
    }

    const listing = await getListingById(id);
    if (!listing) {
        return res.status(404).json({ error: "Listing not found." });
    }
    res.json(listing);
}

async function getMyListingsController(req, res, next) {
    try {
        const listings = await getMyListings(req.account.account_id);
        res.json(listings);
    } catch(error) {
        if(error.status) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }
}

// Saves the logged-in tutor's new listing as Pending. TUTOR_LISTING holds a
// single course, so a listing for several courses becomes one row per
// course, each with its own tag and schedule rows, all in one transaction.
// A topic-only listing (no courses) is one row with course_id NULL.
// Only a tutor whose tutor profile is Approved may submit listings.
// Each selected topic now has its own listing row and Subject tag.
async function createListingController(req, res, next) {
    const {
        title,
        description,
        session_length,
        session_modality,
        tag_ids = [],
        services = [],
    } = req.body || {};

    const tutorID = req.account.account_id;

    if (typeof title !== "string" || !title.trim() || title.trim().length > 100) {
        return res.status(400).json({ error: "Title is required and must be at most 100 characters." });
    }
    if (typeof description !== "string" || !description.trim() || description.trim().length > 600) {
        return res.status(400).json({ error: "Description is required and must be at most 600 characters." });
    }
    if (!Number.isSafeInteger(session_length) || session_length < 1) {
        return res.status(400).json({ error: "Session length must be a positive number of minutes." });
    }
    if (!SESSION_MODALITIES.includes(session_modality)) {
        return res.status(400).json({ error: "Session modality must be Online, In Person or Both." });
    }
    if (!Array.isArray(services) || services.length === 0 || !Array.isArray(tag_ids)) {
        return res.status(400).json({ error: "Choose at least one course or topic and provide valid tags." });
    }
    for (const service of services) {
        if (!service || typeof service !== "object") {
            return res.status(400).json({ error: "Invalid listing service." });
        }
        const hasCourse = Number.isSafeInteger(service.course_id) && service.course_id > 0;
        const hasTopic = Number.isSafeInteger(service.topic_id) && service.topic_id > 0;
        if ((!hasCourse && !hasTopic) || (hasCourse && service.topic_id != null) || (hasTopic && service.course_id != null)) {
            return res.status(400).json({ error: "Choose one course or topic per listing." });
        }
        if (!Array.isArray(service.availability) || service.availability.length === 0 || service.availability.some((slot) => !slot || typeof slot !== "object")) {
            return res.status(400).json({ error: "Add at least one valid time per course or topic." });
        }
    }

    let connection;

    try {
        const [profiles] = await db.execute(
            `SELECT approval_status FROM TUTOR_PROFILE WHERE account_id = ?`,
            [tutorID]
        );

        if (profiles[0]?.approval_status !== "Approved") {
            return res.status(403).json({ error: "Only an approved tutor can submit listings." });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();
        const createdListings = [];

        for (const service of services) {
            const courseID = service.course_id || null;
            const listingTags = [...tag_ids];
            if (service.topic_id != null) {
                const [topics] = await connection.execute(
                    `SELECT tag_id FROM TAG WHERE tag_id = ? AND tag_category = 'Subject'`,
                    [service.topic_id]
                );
                if (topics.length === 0) {
                    await connection.rollback();
                    return res.status(400).json({ error: "Choose a valid Subject topic." });
                }
                if (!listingTags.includes(service.topic_id)) {
                    listingTags.push(service.topic_id);
                }
            }
            const [listingResult] = await connection.execute(
                `INSERT INTO TUTOR_LISTING
                (tutor_account_id, title, description, course_id, session_length, session_modality)
                VALUES (?,?,?,?,?,?)`,
                [
                    tutorID,
                    title.trim(),
                    description.trim(),
                    courseID,
                    session_length,
                    session_modality,
                ]
            );

            //get listing tags
            const listingID = listingResult.insertId;
            for (const tagID of listingTags) {
                await connection.execute(
                    `INSERT INTO TUTOR_LISTING_TAG (tutor_listing_id, tag_id)
                     VALUES (?,?)`,
                    [listingID, tagID]
                );
            }

            //get AVAILABILITY
            for (const slot of service.availability) {
                await connection.execute(
                    `INSERT INTO AVAILABILITY
                     (tutor_account_id, tutor_listing_id,
                      start_date, start_time, end_time, recurrence, end_date)
                     VALUES (?,?,?,?,?,?,?)`,
                    [
                        tutorID,
                        listingID,
                        slot.start_date,
                        slot.start_time,
                        slot.end_time,
                        slot.recurrence,
                        slot.end_date || null,
                    ]
                );
            }

            createdListings.push({
                tutor_listing_id: listingID,
                course_id: courseID,
                title: title.trim(),
                description: description.trim(),
                session_length,
                session_modality,
                approval_status: "Pending",
                tag_ids: listingTags,
                availability: service.availability,
            });
        }

        await connection.commit();

        res.status(201).json(createdListings);
    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        // A course or tag that doesn't exist, or a schedule row that breaks
        // an AVAILABILITY rule, is a problem with the request, not the server
        const badReference = error.errno === 1452;
        const badValue = [1048, 1265, 1292, 1366, 3819].includes(error.errno);
        if (badReference || badValue) {
            return res.status(400).json({ error: "The listing has an invalid course, tag or schedule." });
        }

        next(error);
    } finally {
        if (connection) {
            connection.release();
        }
    }
}

async function getBlockedDatesController(req, res, next) {
    try {
        res.json(await findBlockedDates());
    } catch (error) {
        next(error);
    }
}

module.exports = {
    getListings,
    getListing,
    getMyListingsController,
    createListingController,
    getBlockedDatesController
};
