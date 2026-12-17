const { occursOn, addDays } = require('./sessionSchedule');
const QUEUE_LIMIT = 10;
const HORIZON = 28;
function minutes(time) { const [h,m]=time.split(':').map(Number); return h*60+m; }
function overlap(a, al, b, bl) { return minutes(a)<minutes(b)+bl && minutes(b)<minutes(a)+al; }
function validDate(date) {
    if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    const d=new Date(date+'T00:00:00Z');
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10)===date;
}
function future(date,time,clock) { return date>clock.today || (date===clock.today && time+':00'>clock.now_time); }
function sessionInfo(listing,date,row,bookings,student) {
    const same=bookings.filter(a=>a.appointment_date===date && Number(a.tutor_listing_id)===Number(listing.tutor_listing_id) && a.appointment_time===row.start_time);
    const queue=same.filter(a=>a.appointment_status==='Requested');
    const booked=bookings.some(a=>a.appointment_date===date && a.appointment_status==='Confirmed' && overlap(row.start_time,listing.session_length,a.appointment_time,a.session_length));
    const own=same.find(a=>Number(a.student_account_id)===Number(student));
    return {tutor_listing_id:Number(listing.tutor_listing_id),session_date:date,session_time:row.start_time,end_time:row.end_time,
        queue_count:queue.length,queue_limit:QUEUE_LIMIT,is_booked:booked,is_full:queue.length>=QUEUE_LIMIT,my_status:own?.appointment_status||null};
}
function expand(listing,schedule,bookings,blocked,clock,student) {
    const result=[]; const seen=new Set();
    for(let i=0;i<HORIZON;i++) {
        const date=addDays(clock.today,i); if(blocked.has(date)) continue;
        for(const row of schedule) {
            const key=date+' '+row.start_time;
            if(!seen.has(key)&&occursOn(row,date)&&future(date,row.start_time,clock)&&minutes(row.end_time)-minutes(row.start_time)===listing.session_length) {
                seen.add(key); result.push(sessionInfo(listing,date,row,bookings,student));
            }
        }
    }
    return result.sort((a,b)=>(a.session_date+a.session_time).localeCompare(b.session_date+b.session_time));
}
module.exports={QUEUE_LIMIT,HORIZON,validDate,future,sessionInfo,expand,minutes};
