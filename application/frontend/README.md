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

SearchPage is responsible for holding the searching for Tutors 

```text
GET /api/listings?search=<text>&category=<category>
```

This is what calls the /api/listing from SearchPage.jsx

```text
useEffect(() => {
    async function loadListings() {
      setLoading(true);
      setError("");

      try {
        const parameters = new URLSearchParams({
          search: searchButton.trim(),
          category: category,
        });

        const response = await fetch(`/api/listings?${parameters}`);

        if (!response.ok) {
          throw new Error("Unable to load listings");
        }

        const data = await response.json();
        
        setListings(data.results);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }

    loadListings();
  }, [searchButton, category]);
```

The page expects the backend response to contain a `results` array. Each listing should include at least:

```js
{
  id,
  title,
  description,
  category,
  price
  imageUrl: null
}
```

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
- A backend that provides `/api/listings` and `/api/test`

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

### `GET /api/listings`

Query parameters:

- `search`: submitted search text
- `category`: selected category, or an empty string for all categories

Example response:

```json
{
  "results": [
    {
      id: 4,
      title: "Sara Hernandez",
      description: "ECON 101 | Helps beginner Economic students",
      category: "Economics",
      price: 30,
      imageUrl: null
    }
  ]
}
```

### `GET /api/test`

Returns a JSON object with a `message` property used by the Backend Test page.

## Error and Loading States

The Search Page displays:

- `Loading...` while listings are being requested.
- `No listings found.` when the request succeeds but returns no listings.
- An error message when the request fails.

The Backend Test page displays `Could not connect to backend` if `/api/test` cannot be reached.
