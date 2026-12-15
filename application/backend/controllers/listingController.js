const { searchListings, getListingById } = require("../services/listingService");
const { splitFilterList } = require("../middleware/validateListingSearch");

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

async function createListingController(req, res) { 
    const {
        title, 
        description, 
        course_ids = [],
        session_length,
        session_modality,
        tag_ids = [],
        availability = [],
    } = req.body;

    //get tutor id from authenticated user
    const tutorID = req.user?.tutor_id;

    if(!tutorID) { 
        return res.status(401).json()({
            message: "Please log in with a valid tutor profile."
        });
    }

    let connection;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();
        const createdListings = [];

        const services = course_ids.length > 0 ? course_ids:[null];

        for(const courseID of services){
            const[listingResult] = await connection.execute(
                `INSER INTO TUTOR_LISTING
                (tutor_listing_id, title, description, course_id, session_length, session_modality, status)
                VALUES (?,?,?,?,?,?,?)`,
                [
                    tutorID, courseID, 
                    title.trim(), description.trim(), 
                    session_length, session_modality, 
                    "PENDING"
                ]
            
            );

            //get listing tags
            const listingID = listingResult.insertId;
            for(const tagID of tag_ids){
                await connection.execute(
                    `INSERT INTO TUTOR_LISTING_TAG
                     VALUES(?,?)`,
                     [listingID, tagID]
                ); 
            }

            //get AVAILABILITY
            for (const slot of availability) {
                await connection.execute(
                    `INSERT INTO AVAILABILITY
                     (availability_id, tutor_account_id, tutor_listing_id, 
                     start_date, start_time, end_time, reccurence, end date)
                      VALUES(?,?,?,?,?,?,?,?)`
                    [
                        listingID,
                        slot.start_date,
                        slot.start_time,
                        slot.end_time,
                        slot.recurrence,
                        slot.end_date || null
                    ]
                );
            }

            createdListings.push({
                listing_id: listingID,
                course_id: courseID,
                title: title.trim(),
                description: description.trim(),
                session_length,
                session_modality,
                status: "PENDING"
            });
        }
        
        await connection.commit();

        res.status(201).json(createdListings);
    } catch(error){
        if(connection){
            await connection.rollback();
        }

        console.error("CREATE LISTING ERR: ",error);
    } finally {
        if (connection) {
            connection.release();
        }
    }

};

module.exports = {
    getListings,
    getListing,
    createListingController
};
