const test=require('node:test');
const assert=require('node:assert/strict');
const {expand,sessionInfo,validDate}=require('../services/bookingRules');
const listing={tutor_listing_id:1,session_length:60};
const row={start_date:'2027-01-01',end_date:'2027-01-15',start_time:'10:00',end_time:'11:00',recurrence:'Weekly'};
const clock={today:'2027-01-01',now_time:'10:00:00'};
test('calendar validation rejects impossible dates',()=>{assert.equal(validDate('2027-02-29'),false);assert.equal(validDate('2028-02-29'),true);});
test('recurrence excludes started and blocked sessions',()=>{const slots=expand(listing,[row],[],new Set(['2027-01-08']),clock,2);assert.deepEqual(slots.map(s=>s.session_date),['2027-01-15']);});
test('queue counts requested students and identifies own request',()=>{const bookings=Array.from({length:10},(_,i)=>({student_account_id:i+2,tutor_listing_id:1,appointment_date:'2027-01-08',appointment_time:'10:00',session_length:60,appointment_status:'Requested'}));const slot=sessionInfo(listing,'2027-01-08',row,bookings,2);assert.equal(slot.queue_count,10);assert.equal(slot.is_full,true);assert.equal(slot.my_status,'Requested');});
test('confirmed overlapping session on another listing blocks slot',()=>{const bookings=[{student_account_id:3,tutor_listing_id:2,appointment_date:'2027-01-08',appointment_time:'09:30',session_length:60,appointment_status:'Confirmed'}];assert.equal(sessionInfo(listing,'2027-01-08',row,bookings,2).is_booked,true);bookings[0].appointment_time='09:00';assert.equal(sessionInfo(listing,'2027-01-08',row,bookings,2).is_booked,false);});
test('cancelled bookings do not consume capacity when omitted by repository',()=>{assert.equal(sessionInfo(listing,'2027-01-08',row,[],2).queue_count,0);});

test('session response exposes the configured queue capacity', () => {
    const { sessionInfo, QUEUE_LIMIT } = require('../services/bookingRules');
    const session = sessionInfo(
        { tutor_listing_id: 1, session_length: 60 },
        '2027-01-08',
        { start_time: '10:00', end_time: '11:00' },
        [],
        2
    );
    assert.equal(session.queue_limit, QUEUE_LIMIT);
    assert.equal(session.queue_count, 0);
});
