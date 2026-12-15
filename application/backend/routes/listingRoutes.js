const express = require("express");
const db = require("../db");

const { getListings, getListing, getMyListingsController } = require("../controllers/listingController");
const { validateListingSearch } = require("../middleware/validateListingSearch");

const { optionalAuth } = require("../middleware/requireAuth");
const { getListingSessions } = require("../controllers/bookingController");

const router = express.Router();

// search and list tutor listings
router.get("/", validateListingSearch, getListings);
// details for one listing
router.get("/:id/sessions", optionalAuth, getListingSessions);
router.get("/:id", getListing);

// create listing
//(add row to APPOINTMENTS table)
router.post("/", async(req, res) => { 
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

});


module.exports = router;
