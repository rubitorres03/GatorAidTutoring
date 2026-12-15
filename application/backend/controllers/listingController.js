const { searchListings, getListingById, getMyListings } = require("../services/listingService");
const { splitFilterList } = require("../middleware/validateListingSearch");
const db = require("../db");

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
async function createListingController(req, res, next) {
    const {
        title,
        description,
        course_ids = [],
        session_length,
        session_modality,
        tag_ids = [],
        availability = [],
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
    if (!Array.isArray(course_ids) || !Array.isArray(tag_ids) || !Array.isArray(availability)) {
        return res.status(400).json({ error: "course_ids, tag_ids and availability must be lists." });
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

        const services = course_ids.length > 0 ? course_ids : [null];

        for (const courseID of services) {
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
            for (const tagID of tag_ids) {
                await connection.execute(
                    `INSERT INTO TUTOR_LISTING_TAG (tutor_listing_id, tag_id)
                     VALUES (?,?)`,
                    [listingID, tagID]
                );
            }

            //get AVAILABILITY
            for (const slot of availability) {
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

module.exports = {
    getListings,
    getListing,
    getMyListingsController,
    createListingController
};
