const repo=require('../repositories/bookingRepository');
const {runAsTransaction}=require('../repositories/runAsTransaction');
const {lockListingScheduleRows}=require('../repositories/listingScheduleRepository');
const {occursOn,addDays}=require('./sessionSchedule');
const rules=require('./bookingRules');
const {getMyStudentAppt}=require('./apptService');
function fail(status,message,conflicts) { const e=new Error(message); e.status=status; if(conflicts)e.conflicts=conflicts; throw e; }
function idOf(value) { const id=Number(value); if(!['number','string'].includes(typeof value)||!Number.isSafeInteger(id)||id<1) fail(400,'Invalid listing ID.'); return id; }
// nit: please make sure to follow proper code formatting & do not exceed 100 chars in a line
// nit: longer, non-obvious code should be commented to be human-readable
async function listSessions(id,student) {
    // issue (non-blocking): use a temporary variable here, generally avoid changing the 
    // value of an argument unless necessary
    id=idOf(id);
    const listing=await repo.getPublicListing(repo.db,id); if(!listing)fail(404,'Listing not found.');
    const clock=await repo.getClock(repo.db), end=addDays(clock.today,rules.HORIZON-1);
    const [schedule,blocked,bookings]=await Promise.all([repo.getSchedule(repo.db,id),repo.getBlocked(repo.db,clock.today,end),repo.getTutorBookings(repo.db,listing.tutor_account_id,clock.today,end)]);
    return rules.expand(listing,schedule,bookings,blocked,clock,student);
}
// nit: please make sure to follow proper code formatting & do not exceed 100 chars in a line
// nit: longer, non-obvious code should be commented to be human-readable
async function requestSession(account,body) {
    if(account.role!=='Student')fail(403,'Only students can request tutoring.');
    body=body||{}; const id=idOf(body.tutor_listing_id), date=body.appointment_date,time=body.appointment_time;
    if(!rules.validDate(date)||typeof time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))fail(400,'Invalid appointment date or time.');
    if(body.allow_overlap!==undefined&&typeof body.allow_overlap!=='boolean')fail(400,'allow_overlap must be a boolean.');
    const created=await runAsTransaction(async connection=>{
        const listing=await repo.getPublicListing(connection,id,true); if(!listing)fail(404,'Listing not found.');
        if(Number(account.account_id)===Number(listing.tutor_account_id))fail(403,'You cannot book your own listing.');
        const clock=await repo.getClock(connection);
        if(!rules.future(date,time,clock))fail(409,'This session has already started.');
        if(date>=addDays(clock.today,rules.HORIZON))fail(400,"Not one of the listing's sessions.");
        const rows=await lockListingScheduleRows(connection,listing.tutor_account_id,id,time);
        const row=rows.find(r=>occursOn(r,date)&&rules.minutes(r.end_time)-rules.minutes(r.start_time)===listing.session_length);
        if(!row)fail(400,"Not one of the listing's sessions.");
        if((await repo.getBlocked(connection,date,date)).has(date))fail(409,'Session is no longer offered.');
        const bookings=await repo.getTutorBookings(connection,listing.tutor_account_id,date,date,true);
        const info=rules.sessionInfo(listing,date,row,bookings,account.account_id);
        if(info.my_status)fail(409,'You already requested this session.');
        if(info.is_booked)fail(409,'This session is already booked.');
        if(info.is_full)fail(409,'The session queue is full.');
        const conflicts=await repo.getStudentConflicts(connection,account.account_id,date,time,listing.session_length);
        if(conflicts.length&&body.allow_overlap!==true)fail(409,'This session overlaps with an existing appointment.',conflicts);
        return repo.insertRequest(connection,account.account_id,listing,date,time);
    });
    return getMyStudentAppt(account.account_id,created.appointment_id);
}
module.exports={listSessions,requestSession};
