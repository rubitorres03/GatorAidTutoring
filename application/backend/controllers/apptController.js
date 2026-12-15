const { getMyStudentAppt, getMyStudentAppts, confirmTutorAppt, declineTutorAppt,
        cancelApptAsStudent, cancelApptAsTutor, getMyTutorAppts, completeTutorApptService, bookAppt }
    = require("../services/apptService");

async function getMyStudentApptController(req, res, next) {
    try {
        const appt = await getMyStudentAppt(
            req.account.account_id,
            req.params.appointmentId
        );

        res.json(appt);
    } catch (error) {
        if(error.status) {
            return res.status(error.status).json({
                error: error.message,
            });
        }

        next(error);
    }
}

async function listMyStudentApptsController(req, res, next) {
    try {
        const appts = await getMyStudentAppts(req.account.account_id);
        res.json(appts);
    } catch (error) {
        next(error);
    }
}

async function confirmTutorApptController(req, res, next) {
    try {
        const appt = await confirmTutorAppt(req.account.account_id, req.params.id);
        res.json(appt);
    } catch(error) {
        if(error.status) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }
}

async function declineTutorApptController(req, res, next) {
    try {
        const appt = await declineTutorAppt(req.account.account_id, req.params.id);
        res.json(appt);
    } catch(error) {
        if(error.status) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }
}

async function cancelStudentApptController(req, res, next) {
    try {
        const appt = await cancelApptAsStudent(req.account.account_id, req.params.id);
        res.json(appt);
    } catch(error) {
        if(error.status) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }
}

async function cancelTutorApptController(req, res, next) {
    try {
        const appt = await cancelApptAsTutor(req.account.account_id, req.params.id);
        res.json(appt);
    } catch(error) {
        if(error.status) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }
}

async function getMyTutorApptsController(req, res, next) {
    try {
        const appts = await getMyTutorAppts(req.account.account_id);
        res.json(appts);
    } catch(error) {
        if(error.status) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }
}

async function completeTutorApptController(req, res, next) {
    try {
        const appt = await completeTutorApptService(req.account.account_id, req.params.id);
        res.json(appt);
    } catch(error) {
        if(error.status) {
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

module.exports = {
    bookApptController,
    getMyStudentApptController,
    listMyStudentApptsController,
    confirmTutorApptController,
    declineTutorApptController,
    cancelStudentApptController,
    cancelTutorApptController,
    getMyTutorApptsController,
    completeTutorApptController
};
