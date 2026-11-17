
# GatorAid: Listing Search API

## GET /api/listings

Returns the public tutor listings that match all of the supplied filters.
A listing is public when it is Approved, its tutor's Tutor Profile is
Approved, and the tutor's Account is Active (M2 §5.4).

### Query Parameters

All parameters are optional. An empty value means "no filter".

| Parameter | Type | Description |
|---|---|---|
| search | string | Case-insensitive substring match on the listing title, description, tutor name, course name, course code (e.g. `CSC 220`), or tag name (e.g. `Exam Prep`) |
| course | string | Exact course code, e.g. `CSC 220` |
| department | string | Exact department name, e.g. `Computer Science` |
| modality | string | `Online`, `In Person`, or `Both`. `Online` and `In Person` also return listings offered `Both` ways |
| availability | string | A weekday, `Monday` … `Sunday`. Returns listings whose own schedule still has a date on that weekday, today or later, that is not a blocked date |

Filters combine: a listing must satisfy every filter given. With no
filters, all public listings are returned. Each listing appears once.

Any other parameter returns HTTP 400 with an `invalidParams` array.

### Example Request

GET /api/listings?search=exam&department=Mathematics&availability=Tuesday

### Success Response: HTTP 200

```json
{
    "search": "exam",
    "course": "",
    "department": "Mathematics",
    "modality": "",
    "availability": "Tuesday",
    "count": 1,
    "results": [
        {
            "id": 6,
            "title": "Calculus II Series and Sequences",
            "description": "Convergence tests, power series, and Taylor series broken down step by step.",
            "course": "MATH 227",
            "courseName": "Calculus II",
            "tutorName": "Daniel Ortiz"
        }
    ]
}
```

`course` and `courseName` are `null` for a topic-only listing.

### Validation Errors: HTTP 400

- `{ "error": "Unsupported query parameters.", "invalidParams": [...] }`
- `{ "error": "Search filters must be strings." }`: for example, a repeated parameter (`?search=a&search=b`)
- `{ "error": "Invalid search filter value." }`: an unknown modality or weekday, or a department name over 100 characters


## GET /api/listings/:id

Returns one public tutoring listing by its numeric `tutor_listing_id`.

- **200**: Listing object with `id`, `title`, `description`, `course`, `courseName`, `tutorName`, `sessionLength`, `sessionModality`, and `approvalStatus`.
- **400**: `{ "error": "Invalid listing ID." }` for a non-positive or non-integer ID.
- **404**: `{ "error": "Listing not found." }` if no public listing has that ID.
- **500**: Standard generic error handler response when the database fails.
