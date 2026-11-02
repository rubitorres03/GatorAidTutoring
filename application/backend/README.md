# GatorAid Backend

## Overview
Our backend provides the tutoring platform's API endpoints using Node + Express... also communicating with the frontend via http. 
Our current vertical prototype implements search/filtering for tutors through a Node/Express API connected to a MySQL database.

## Stack

- **Node.js** — JS runtime
- **Express 5** — HTTP server and API routing
- **CORS** — Enables cross-origin requests
- **Supertest** — Automated HTTP endpoint testing
- **Node.js Test Runner** — Runs backend tests
- **MySQL** — database
- **mysql2** — Node.js driver for MySQL
- **dotenv** — loads local database configuration

## Project Structure

```text
backend/
├── controllers/
│   └── listingController.js
├── middleware/
│   ├── errorHandler.js
│   └── validateListingSearch.js
├── repositories/
│   └── listingRepository.js
├── routes/
│   └── listingRoutes.js
├── services/
│   └── listingService.js
├── tests/
│   └── listingRoutes.test.js
├── API.md
├── db.js
├── package.json
├── package-lock.json
└── server.js
```

### Directory Responsibilities

| component | responsibility |
|---|---|
| `server.js` | configures express, registers routes/middleware, and starts server |
| `routes/` | maps API endpoints to req handlers |
| `controllers/` | processes http requests and returns responses |
| `services/` | handles application logic, like listing search/filtering |
| `repositories/` | retrieves listing data |
| `db.js` | loads db config and creates reusable mySQL connection pool used by repos |
| `middleware/` | validates requests and handles errors |
| `tests/` | has automated API tests |
| `API.md` | documents endpoints, parameters, and response formats |

## Backend Architecture

Backend separates http handling, application logic, and data access.

```text
       frontend
          |
          v
       express
          |
          v
        routes
          |
          v
          VM
          |
          v
      controllers
          |
          v
       service
          |
          v
        repo
          |
          v
db.js connection pool
          |
          v
      mysql db
```

Listing search: route validates query parameters before controller retrieves search criteria. The service passes the search criteria to the repo, which executes the SQL query in MySQL.

## Prereq

- node.js compatible with the installed project dependencies
- npm
- local copy of the team repository

## Installation

navigate to the backend directory:

```bash
cd application/backend
```

install dependencies:

```bash
npm ci
```

`npm ci` installs dependencies specified in `package-lock.json`.

## Running the Backend

### Development

```bash
npm run dev
```

this runs the express server in watch mode and automatically restarts when backend files change.

### Normal Startup

```bash
npm start
```

starts server w/o watch mode.

backend currently listens on:

```text
http://localhost:3000
```

to verify server is running:

```text
http://localhost:3000/api/test
```

expected response:

```json
{
  "message": "Backend is connected!"
}
```

## API Endpoints

| method | endpoint | desc |
|---|---|---|
| GET | `/api/test` | verifies backend is running |
| GET | `/api/listings` | retrieves tutor listings, optionally filtered by search text/category |

example request:

```text
GET /api/listings?search=CSC&category=Computer%20Science
```

The listing endpoint supports optional `search` and `category` parameters. 
Search matches listing titles or descriptions w/o case sensitivity. Category filtering can be combined with text searching.
Successful responses contain search parameters, result count, and matching listings. 
For full request and response specifications, see [API.md](./API.md).

## Automated Testing

The backend uses node.js built-in test runner with supertest.
Run the listing API tests from backend directory:

```bash
node --test tests/listingRoutes.test.js
```

Current tests cover:

- Returning listings w/o filters
- Searching listing titles
- Searching listing descriptions
- Combining search/category filters
- Rejecting invalid/repeated parameters
- Rejecting unsupported parameters
- Returning http 404 for unknown endpoints

Existing tests use predictable mock listing data. Need to be adapted when database-backed integration is introduced.

## Database Integration

`db.js` loads the database configuration from .env and creates a mySQL connection pool using `mysql2/promise`.

The connection pool allows the backend to reuse database connections. It is configured with a max of 10 connections so we do not need to do a new database login for every query.

`listingRepository.js` imports the pool from `db.js` and uses it to execute SQL queries.

The current implementation:

- retrieves tutor listings from Mysql
- searches titles/descs using sql `LIKE` queries
- combines search/category conditions
- preserves frontend facing api response format where possible

## Development Status
### Implemented:
express server, listing search/filter endpoint, layered architecture, query validation, error handling, api documentation, mysql integration, db connection pooling, and automated tests.

### Pending: 
Database backed testing and verification of complete frontend-to-db search workflow.