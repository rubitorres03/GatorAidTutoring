# Gator Aid

## Routes

| Route | Page | Description |
| --- | --- | --- |
| `/` | Search Page | Search Page is Default Home Page. |
| `/listings` | Search Page | Search page. |
| `/team` | Team Page | Display Team. |
| `/about/:name` | About Page | Shows About Us. |
| `/backend` | Backend Test | Tests the frontend connection to the backend API. |

## Project Structure

```text
src/
├── assets/
├── components/
│   └── TopBar.jsx
├── pages/
│   ├── AboutPage.jsx
│   ├── BackendTest.jsx
│   ├── SearchPage.jsx
│   └── TeamPage.jsx
├── stylesheet/
│   ├── SearchPage.css
│   └── TopBar.css
├── App.css
├── App.jsx
├── index.css
└── main.jsx
```

## Main Components

### `App.jsx`

Sets up uses Browser Router, Top Bar, and Routes for the Page Navigation.

### `TopBar.jsx`

The Navigation Bar that leads to the SearchPage, About Us, and Backend Test and it relies on
import { NavLink } from "react-router-dom"; which helps navigate between pages.

### `SearchPage.jsx`

SearchPage searches tutor listings and tutor profiles. The search text and
an optional course code come from the URL (`/listings?search=...&course=...`);
the sidebar checkboxes add filters. Checked boxes in one group are sent as a
comma-separated list and match any of them; different groups must all match.

```text
GET /api/listings?search=<text>&course=<code>&department=<a,b>&modality=<a,b>&availability=<day,day>
GET /api/tutors?search=<text>&course=<code>&department=<a,b>&modality=<a,b>&availability=<day,day>
```

The search type picker chooses which requests are made: All (both),
Active Listings (`/api/listings` only), or Tutors (`/api/tutors` only).
Listing cards link to `/listings/:id`; tutor cards link to `/tutors/:id`
(the tutor profile page, `TutorProfilePage.jsx`).

The page reads these fields from each result in `results`:

```js
// listing
{ id, title, description, course, courseName, tutorName, department, modality, available_days }

// tutor
{ account_id, name, major, tutor_profile_bio, session_modality, available_days }
```

`available_days` is an array of day names, Monday first, shown as day badges.

### `TeamPage.jsx` and `AboutPage.jsx`

`TeamPage` displays links for each team member. Selecting a member navigates to `/about/:name`, where `AboutPage` to show each About Me for each Member

### `BackendTest.jsx`

Requests `GET /api/test` when the page loads. The expected response is JSON containing a message:

```json
{
  "message": "Backend connected successfully"
}
```

## Requirements

- Node.js and npm
- A React project setup, such as Vite
- `react`
- `react-dom`
- `react-router-dom`
- A backend that provides `/api/listings`, `/api/tutors` and `/api/test`

## Installation

1. Git Clone
  ```bash
  git clone https://github.com/CSC-648-SFSU/csc648fall2026sections123-csc648-fa26-123-team04.git
  ```


2. Enter the Directory
  ```bash
   cd csc648fall2026sections123-csc648-fa26-123-team04
  ```

3. Install dependencies for Frontend

   ```bash
   cd application
   cd frontend
   npm install
   ```

4. Start the frontend development server:

   ```bash
   npm run dev
   ```

5. Click on the URL


## Backend Integration

The frontend uses relative API paths. As a result the frontend development server must proxy `/api` requests to the backend, or the frontend and backend must be on at the same time.

Required endpoints:

### `GET /api/listings` and `GET /api/tutors`

Query parameters (all optional):

- `search`: submitted search text
- `course`: exact course code, e.g. `CSC 220`
- `department`: department names, comma-separated
- `modality`: `Online`, `In Person` or `Both`, comma-separated
- `availability`: day names, comma-separated

See `application/backend/API.md` for the full response format.

### `GET /api/tutors/:id`

The public tutor profile shown by the tutor profile view.

### `GET /api/test`

Returns a JSON object with a `message` property used by the Backend Test page.

## Error and Loading States

The Search Page displays:

- `Loading...` while results are being requested.
- `No results found.` when the requests succeed but return nothing.
- An error message when the request fails.

The Backend Test page displays `Could not connect to backend` if `/api/test` cannot be reached.
