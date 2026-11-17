
# GatorAid: Listing Search API

## GET /api/listings

Returns tutor listings matching the supplied search and category filters.

### Query Parameters

| Parameter | Type | Required | Description |
|---|---|---|---|
| search | string | No | Case-insensitive substring search across listing titles and descriptions |
| category | string | No | Case-insensitive exact category match |

If both params are provided then listings shall satisfy both filters.

No provided params = all listings are returned.

Only `search` and `category` shall be accepted as query params.

### Example Request

GET /api/listings?search=CSC&category=Computer%20Science

### Success Response: HTTP 200

{
    "search": "CSC",
    "category": "Computer Science",
    "count": 1,
    "results": [
        {
        "id": 1,
        "title": "CSC 648 Software Engineering Tutoring",
        "description": "Help with software engineering concepts and projects.",
        "category": "Computer Science",
        "price": 25,
        "imageUrl": null
        }
    ]
}

### Validation Error: HTTP 400

{
"error": "Search and category must be strings."
}

Unsupported query parameters return HTTP 400 with an
`invalidParams` array.


## GET /api/listings/:id

Returns one tutoring listing by its numeric `TUTOR_LISTING_ID`.

- **200**: Listing object containing `id`, `title`, `description`, `category`, `price`, and `imageUrl`.
- **400**: `{ "error": "Invalid listing ID." }` for a non-positive or non-integer ID.
- **404**: `{ "error": "Listing not found." }` if no matching record exists.
- **500**: Standard generic error handler response when the database fails.
