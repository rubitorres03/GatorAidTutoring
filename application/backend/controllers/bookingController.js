const {listSessions,requestSession}=require('../services/bookingService');
async function getListingSessions(req,res,next) {
    try { res.json(await listSessions(req.params.id,req.account?.account_id)); } catch(e){next(e);}
}
async function createAppointment(req,res,next) {
    try { res.status(201).json(await requestSession(req.account,req.body)); }
    // nit: try not to exceed 100 chars in one line
    catch(e){ if(e.status===409&&e.conflicts)return res.status(409).json({error:e.message,conflicts:e.conflicts}); next(e); }
}
module.exports={getListingSessions,createAppointment};
