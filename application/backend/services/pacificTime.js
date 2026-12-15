// Session dates and times are Pacific time (America/Los_Angeles: PST in
// winter, PDT in summer). The database server's clock is UTC, so "now" for
// any started or ended check comes from here instead of CURRENT_TIMESTAMP,
// CURRENT_DATE, NOW() or a bare new Date().

const PACIFIC_PARTS = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
});

// The current Pacific date and time:
//   date      - "YYYY-MM-DD"
//   time      - "HH:MM:SS"
//   timestamp - "YYYY-MM-DD HH:MM:SS", which MySQL compares correctly with
//               TIMESTAMP(appointment_date, appointment_time)
function pacificNow(now = new Date()) {
    const parts = {};
    for (const part of PACIFIC_PARTS.formatToParts(now)) {
        parts[part.type] = part.value;
    }

    const date = `${parts.year}-${parts.month}-${parts.day}`;
    const time = `${parts.hour}:${parts.minute}:${parts.second}`;

    return { date, time, timestamp: `${date} ${time}` };
}

module.exports = { pacificNow };
