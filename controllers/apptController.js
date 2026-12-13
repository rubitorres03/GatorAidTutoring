const { getMyStudentAppt} = require("../services/apptService");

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

module.exports = {
    getMyStudentApptController,
};