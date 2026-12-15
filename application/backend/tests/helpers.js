// Shared setup for the API tests. They run against the database in .env,
// which must be the test database, loaded with db/schema.sql and
// db/mockdata.sql. Account IDs used in tests are the ones in mockdata.sql:
//   2 - Maya Chen: student account profile and an Approved tutor profile
//   6 - Alex Rivera: Pending tutor profile
//   7 - Sam Nguyen: student only, with picked courses and tags, no tutor profile

const request = require("supertest");
const app = require("../server");

// Every mock account has this password (see mockdata.sql).
const MOCK_PASSWORD = "Password123!";

const MOCK_EMAILS = {
    2: "mchen@sfsu.edu",
    6: "arivera@sfsu.edu",
    7: "snguyen@sfsu.edu",
};

// A supertest agent logged in as a mock account. It keeps the session
// cookie, so later requests made with it are logged in.
async function loginAs(accountId) {
    const agent = request.agent(app);
    const response = await agent
        .post("/api/auth/login")
        .send({ email: MOCK_EMAILS[accountId], password: MOCK_PASSWORD });

    if (response.status !== 200) {
        throw new Error(`Login as account ${accountId} failed: ${response.status}`);
    }

    return agent;
}

// A request with no session cookie: a guest (a visitor with no account).
function asGuest() {
    return request(app);
}

module.exports = { app, loginAs, asGuest };
