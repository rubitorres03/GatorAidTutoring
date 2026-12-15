const {
    getMyStudentAppt,
    bookAppt,
    confirmAppt,
    declineAppt,
    completeAppt,
    cancelAppt
} = require("../services/apptService");

// Get one appointment belonging to the logged-in student
async function getMyStudentApptController(req, res, next) {
    try {
        const appt = await getMyStudentAppt(
            req.account.account_id,
            req.params.appointmentId
        );

        if (!appt) {
            return res.status(404).json({
                error: "Appointment not found.",
            });
        }

        res.json(appt);
    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                error: error.message,
            });
        }

        next(error);
    }
}

// Get one appointment belonging to the logged-in tutor
async function getMyTutorApptController(req, res, next) {
    try {
        const appt = await getMyTutorAppt(
            req.account.account_id,
            req.params.appointmentId
        );

        if(!appt){
            return res.status(404).json({
                error: "Appointment not found"
            });
        } 

            res.json(appt);
    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }

}
// Student requests a tutoring appointment
async function bookApptController(req, res, next) {
    try {
        const appt = await bookAppt(
            req.account.account_id,
            req.body
        );

        res.status(201).json(appt);
    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                error: error.message,
            });
        }

        next(error);
    }
}

// Tutor confirms an appointment
async function confirmApptController(req, res, next) {
    try {
        const appt = await confirmAppt (
            req.account.account_id,
            req.body
        );

        res.status(201).json(appt);
    } catch (error) {
        if(error.status) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error)
    }
}

// Tutor declines an appointment
async function declineApptController(req, res, next) {
    try {
        const appt = await declineAppt (
            req.account.account_id,
            req.body
        );

        res.status(201).json(appt);
    } catch (error) {
        if(error.status) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error)
    }
}

// Tutor marks appointment as complete
async function completeApptController(req, res, next) {
   try {
        const appt = await completeAppt (
            req.account.account_id,
            req.body
        );

        res.status(201).json(appt);
    } catch (error) {
        if(error.status) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error)
    } 
}

// Appointment gets cancelled 
async function cancelApptController(req, res, next) {
   try {
        const appt = await cancelAppt (
            req.account.account_id,
            req.body
        );

        res.status(201).json(appt);
    } catch (error) {
        if(error.status) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error)
    } 
}
module.exports = {
    getMyStudentApptController,
    getMyTutorApptController,
    confirmApptController,
    declineApptController,
    completeApptController,
    bookApptController,
    cancelApptController
};
