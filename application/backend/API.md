
# GatorAid API

A request body that is not valid JSON answers **400**
`{ "error": "Request body must be valid JSON." }` on every endpoint.

# Listing Search

## GET /api/listings

Returns the public tutor listings that match all of the supplied filters.
A listing is public when it is Approved, its tutor's Tutor Profile is
Approved, and the tutor's Account is Active.

### Query Parameters

All parameters are optional. An empty value means "no filter".

`department`, `modality` and `availability` take one value or a
comma-separated list (`department=Mathematics,Physics`). A listing matches a
list when it matches any value in it.

| Parameter | Type | Description |
|---|---|---|
| search | string | Case-insensitive substring match on the listing title, description, tutor name, course name, course code (e.g. `CSC 220`), or tag name (e.g. `Exam Prep`). At most 40 characters after trimming. `%` and `_` match only themselves, not any text |
| course | string | Exact course code, e.g. `CSC 220` |
| department | list | Exact department names, e.g. `Computer Science` |
| modality | list | `Online`, `In Person`, or `Both`. `Online` and `In Person` also return listings offered `Both` ways |
| availability | list | Weekdays, `Monday` … `Sunday`. Returns listings whose own schedule still has a date on one of those weekdays, today or later, that is not a blocked date |

Filters combine: a listing must satisfy every filter given. With no
filters, all public listings are returned. Each listing appears once.

Any other parameter returns HTTP 400 with an `invalidParams` array.

### Example Request

GET /api/listings?search=exam&department=Mathematics,Physics&availability=Thursday

### Success Response: HTTP 200

```json
{
    "search": "exam",
    "course": "",
    "department": "Mathematics,Physics",
    "modality": "",
    "availability": "Thursday",
    "count": 1,
    "results": [
        {
            "id": 3,
            "title": "Calculus I: Limits to Integrals",
            "description": "Limits, derivatives, and an introduction to integrals with lots of practice problems.",
            "course": "MATH 226",
            "courseName": "Calculus I",
            "tutorName": "Daniel Ortiz",
            "department": "Mathematics",
            "modality": "In Person",
            "available_days": ["Thursday"]
        }
    ]
}
```

`course`, `courseName` and `department` are `null` for a topic-only listing.
`available_days` lists, Monday first, the weekdays the listing's own
schedule still has a date on, today or later, that is not a blocked date.
It uses the same rule as the `availability` filter.

### Validation Errors: HTTP 400

- `{ "error": "Unsupported query parameters.", "invalidParams": [...] }`
- `{ "error": "Search filters must be strings." }`: for example, a repeated parameter (`?search=a&search=b`)
- `{ "error": "Search text must be 40 characters or fewer." }`: `search` is over 40 characters after spaces are trimmed from both ends
- `{ "error": "Invalid search filter value." }`: an unknown modality or weekday, or a department name over 100 characters, anywhere in a list


## GET /api/listings/:id

Returns one public tutoring listing by its numeric `tutor_listing_id`.

- **200**: Listing object with `id`, `title`, `description`, `course`, `courseName`, `tutorName`, `tutorId` (the tutor's account ID, for messaging the tutor), `sessionLength`, `sessionModality`, `approvalStatus`, and the same `department`, `modality` and `available_days` as the search results.
- **400**: `{ "error": "Invalid listing ID." }` for a non-positive or non-integer ID.
- **404**: `{ "error": "Listing not found." }` if no public listing has that ID.
- **500**: Standard generic error handler response when the database fails.

# Account Profiles and Tutor Profiles

`/api/me/...` always means the logged-in account: the account ID comes from
the session cookie, never from the URL or the request body. These routes
answer **401** `{ "error": "Please log in to continue." }` (or a similar
message) without a valid session.

Errors the user can fix answer with a status and `{ "error": "<message to show>" }`.

## GET /api/profile-options

No login needed. Every course, tag and session modality, for the
registration, account profile and tutor profile forms.

- **200**: `{ "courses": [{ "course_id", "code", "name" }], "tags": [{ "tag_id", "name", "category" }], "modalities": ["Online", "In Person", "Both"] }`

## POST /api/register (terms and conditions)

No login needed. Registration requires the terms and conditions to be accepted:

| Field | Type | Description |
|---|---|---|
| terms_accepted | boolean | Must be `true`. Left out, `false` or any other value creates no account |

- **400**: `{ "error": "You must accept the terms and conditions." }`

## POST /api/register (name and major)

Both are required:

| Field | Type | Description |
|---|---|---|
| name | string | 1-50 characters after trimming. Letters from any alphabet (accented letters included), with words joined by one space, hyphen or apostrophe (`'` or `’`). No digits or symbols |
| major | string | 1-100 characters after trimming |

- **400**: `{ "error": "Enter valid name, major, and SFSU email." }`. No account is created.

## POST /api/register (course and tag picks)

Registration also accepts two optional fields, saved together with the
account (if either is invalid, no account is created):

| Field | Type | Description |
|---|---|---|
| course_ids | number[] | Courses the student wants help with. Left out = none |
| tag_ids | number[] | Tags the student picked, including accommodation tags. Left out = none |

- **201**: `{ "message", "account": { "account_id", "name", "sfsu_email", "major", "role", "course_ids", "tag_ids" } }`
- **400**: an ID that is not a positive whole number, appears twice, or does not exist.

## PUT /api/me

Replaces the logged-in account's account profile (the student side of the
account). Send every field: the form shows them all.

| Field | Type | Rule |
|---|---|---|
| name | string | 1-50 characters after trimming; the same letters-only rule as `POST /api/register` |
| major | string | 1-100 characters after trimming; required |
| account_bio | string or null | Up to 500 characters; null or blank clears it |
| course_ids | number[] | May be empty |
| tag_ids | number[] | May be empty |

- **200**: the updated account profile, in the same shape as `GET /api/me`.
- **400**: a missing or invalid field, or an unknown course or tag. Nothing is saved.

## PUT /api/me/tutor-profile

Edits the logged-in account's tutor profile. Same body and rules as creating
it (`POST /api/me/tutor-profile`): `tutor_profile_bio` (1-500 characters),
`session_modality`, `course_ids`, `tag_ids` (at least one tag, and at least
one course or Subject tag). A tutor profile is approved once, at creation, so
only an Approved tutor profile can be edited; changes are public at once and
it stays Approved.

- **200**: the updated tutor profile, in the same shape as `GET /api/me/tutor-profile`.
- **400**: invalid fields. Nothing is saved.
- **403**: the tutor profile is Pending, Rejected or Removed.
- **404**: the account has no tutor profile.

# Profile Pictures

Pictures are stored in the database. The browser makes the thumbnail and
uploads both files. Only the routes below send image data; everything else
sends a link (`profile_picture_url`, `profile_thumbnail_url`) or null.

## PUT /api/me/profile-picture

Login required. `multipart/form-data` with two files:

| Field | Rule |
|---|---|
| picture | JPEG or PNG, up to 10 MB |
| thumbnail | JPEG, up to 65,535 bytes |

The type is read from the file's content, not from its name or the type the
browser reports. Replaces any earlier picture.

- **200**: the updated account profile, in the same shape as `GET /api/me`.
- **400**: a missing file, an extra field, or a file that is not the right image type.
- **413**: a file that is too large.

## DELETE /api/me/profile-picture

Login required. Removes the picture and its thumbnail.

- **200**: the updated account profile (`profile_picture_url` is null).

## GET /api/me/profile-picture

Login required. The logged-in account's own picture.

- **200**: the image, with its `Content-Type`.
- **404**: no picture is stored.

## GET /api/accounts/:id/picture and GET /api/accounts/:id/thumbnail

No login needed. The picture or thumbnail of an account. The owner (when
logged in) always gets their own. Anyone else, including a guest (a visitor
with no account), only gets the picture of an account with an Approved tutor
profile, because student account profiles are private.

- **200**: the image (the thumbnail is always `image/jpeg`).
- **404**: no picture, a picture this viewer may not see, or an invalid ID.

# Tutor Availability and Public Tutor Profiles

A tutor's general availability is a list of time ranges not tied to a
listing. A listing's own schedule is separate and never changed here.

Each time range:

| Field | Format | Rule |
|---|---|---|
| start_date | `MM/DD/YYYY` | A real calendar date: the first (or only) day |
| start_time, end_time | `HH:MM`, 24-hour | Between 09:00 and 19:00, in 15-minute steps (minutes 00, 15, 30 or 45); `end_time` after `start_time` |
| recurrence | `Once`, `Daily`, `Weekly`, `Biweekly` | Weekly and Biweekly repeat on `start_date`'s weekday |
| end_date | `MM/DD/YYYY` or null | Last possible day of a repeating range; null = no end. Ignored (saved as null) for `Once` |

Responses add `availability_id`, and dates and times use the same formats.

## GET /api/me/availability

Login required. The logged-in tutor's general availability, past ranges included.

- **200**: `{ "availability": [ ...time ranges, earliest first ] }`
- **404**: the account has no tutor profile.

## PUT /api/me/availability

Login required. Replaces all of the tutor's general availability with
`{ "availability": [ ...time ranges ] }` (an empty list removes it all).
Time ranges may not overlap each other, including repeating ranges that land
on the same day at overlapping times; ranges that only touch (10:00-11:00 and
11:00-12:00) are allowed. Nothing is saved unless the whole list is valid.

- **200**: `{ "availability": [ ...saved time ranges ] }`
<<<<<<< HEAD
- **400**: an invalid time range, naming its position (`Time slot 2: ...`), or `Time slots 1 and 3 overlap.`
=======
- **400**: an invalid time range, naming its position (`Time range 2: ...`), or `Time ranges 1 and 3 overlap.`
>>>>>>> be043ed (Implement gamification system)
- **403**: the tutor profile is not Approved.
- **404**: the account has no tutor profile.

## GET /api/tutors

No login needed. Searches the public tutor profiles: the tutor profile is
Approved and the account is Active.

### Query Parameters

All parameters are optional, with the same format and validation errors as
`GET /api/listings`: an empty value means "no filter", and `department`,
`modality` and `availability` take one value or a comma-separated list. A
tutor matches a list when it matches any value in it.

| Parameter | Type | Description |
|---|---|---|
| search | string | Case-insensitive substring match on the name, major, tutor profile bio, and the courses (name, code such as `CSC 220`, or number) and tag names on the tutor profile. At most 40 characters after trimming. `%` and `_` match only themselves, not any text |
| course | string | Exact course code on the tutor profile, e.g. `CSC 220` |
| department | list | Exact department names of courses on the tutor profile |
| modality | list | `Online`, `In Person`, or `Both`. `Online` and `In Person` also return tutors offering `Both` |
| availability | list | Weekdays, `Monday` … `Sunday`. Returns tutors whose general availability still has a date on one of those weekdays, today or later, that is not a blocked date |

- **200**:

```json
{
    "search": "",
    "course": "",
    "department": "Computer Science",
    "modality": "",
    "availability": "",
    "count": 1,
    "results": [
        {
            "account_id": 2,
            "name": "Maya Chen",
            "major": "Computer Science",
            "tutor_profile_bio": "...",
            "session_modality": "Both",
            "available_days": ["Monday", "Wednesday"],
            "profile_thumbnail_url": null
        }
    ]
}
```

`available_days` lists, Monday first, the weekdays the tutor's general
availability still has a date on, with the same rule as the `availability`
filter. `profile_thumbnail_url` is `null` when there is no picture.

- **400**: the same validation errors as `GET /api/listings`.

## GET /api/tutors/:id

No login needed. The public tutor profile of the account with this ID.

- **200**:

```json
{
    "account_id": 2,
    "name": "Maya Chen",
    "major": "Computer Science",
    "tutor_profile_bio": "...",
    "session_modality": "Both",
    "courses": [{ "course_id": 1, "code": "CSC 210", "name": "Introduction to Computer Programming" }],
    "tags": [{ "tag_id": 3, "name": "Project Guidance", "category": "Academic Preference" }],
    "profile_picture_url": "/api/accounts/2/picture",
    "profile_thumbnail_url": "/api/accounts/2/thumbnail",
    "availability": [ ...time ranges that have not ended yet ]
}
```

The email address, the account profile bio, and the courses and tags picked
on the account profile are private and never included.

- **404**: `{ "error": "Tutor not found." }` unless the tutor profile is Approved and the account is Active.

# Tutoring Sessions and Reviews

A student's tutoring session, as the student dashboard and the Rate Tutor
page read it:

```json
{
    "appointment_id": 1,
    "student_account_id": 7,
    "tutor_account_id": 2,
    "tutor_listing_id": 1,
    "appointment_date": "2026-10-21",
    "appointment_time": "18:00",
    "end_time": "19:00",
    "session_length": 60,
    "appointment_status": "Completed",
    "tutor_name": "Maya Chen",
    "listing_title": "CSC 648 Team Project Help",
    "course": { "code": "CSC 648" },
    "has_review": true
}
```

| Field | Format |
|---|---|
| appointment_date | `YYYY-MM-DD` |
| appointment_time, end_time | `HH:MM`, 24-hour |
| session_length | minutes |
| appointment_status | `Requested`, `Confirmed`, `Cancelled`, `Completed` |
| tutor_listing_id, listing_title | null for a direct session (not booked through a listing) |
| course | null for a direct session or a listing with only a topic |
| has_review | true once the session has a review, whatever its approval status |

## GET /api/me/appointments

Login required. Every session the logged-in account booked as a student,
oldest first.

- **200**: `[ ...sessions ]` (an empty list when there are none)

## GET /api/me/appointments/:id

Login required. One session, only if the logged-in account is its student.

- **200**: the session
- **400**: `{ "error": "Invalid appointment ID." }`
- **404**: `{ "error": "Appointment not found." }`, also when the session belongs to another student.

## POST /api/me/tutor-appointments/:id/decline

Login required. The logged-in tutor declines a student in one of their
sessions: one waiting in the queue (Requested) or one already Confirmed.
The appointment becomes Cancelled. Declining a Confirmed student reopens
the spot, so the tutor can accept someone else from the queue.

- **200**: the appointment, with `"appointment_status": "Cancelled"`
- **400**: `{ "error": "Invalid appointment ID." }`
- **404**: `{ "error": "Appointment not found." }`, also when the appointment belongs to another tutor.
- **409**: `{ "error": "Only requested or confirmed appointments can be declined." }`

## POST /api/me/tutor-appointments/:id/cancel-session

Login required. The logged-in tutor cancels a whole session, whether or not
a student is confirmed. `:id` is any Requested or Confirmed appointment in
the session; a session is one listing, date and start time.

For a listing session, in one transaction:

- The date is taken out of the listing's schedule (its AVAILABILITY row),
  so it is no longer offered:
  - a one-time row is deleted;
  - the row's first date: its start date moves to the next date of the
    pattern (+1 day Daily, +7 Weekly, +14 Biweekly);
  - the row's last date: its end date moves to the day before;
  - a date in the middle: the row is split in two. The first keeps its
    start date and ends the day before; the second starts on the next date
    of the pattern and keeps the original end date (or no end date).
- Every Requested or Confirmed appointment in the session becomes
  Cancelled. The rows are kept, so students still see what happened.

For a direct session (no listing) there is no schedule to change, so only
that appointment becomes Cancelled.

- **200**: the appointment named by `:id`, with `"appointment_status": "Cancelled"` and `cancelled_appointments`, the number of appointments cancelled
- **400**: `{ "error": "Invalid appointment ID." }`
- **404**: `{ "error": "Appointment not found." }`, also when the appointment belongs to another tutor.
- **409**: `{ "error": "Only a session with a requested or confirmed appointment can be cancelled." }`

## POST /api/reviews/appointments/:appointmentId

Login required. The session's student rates its tutor, once per Completed
session. The review is saved as Pending and is public only after an
administrator approves it.

Body:

| Field | Rule |
|---|---|
| rating | A JSON number: a whole number from 1 to 5. Text such as `"4"`, `true` and arrays are refused |
| reviewText | Optional; trimmed; at most 600 characters. Empty is saved as null |

- **201**: `{ "review_id": 4, "appointment_id": 7, "review_rating": 5, "review_text": "...", "approval_status": "Pending" }`
- **400**: an invalid appointment ID, rating or review text, or `Only completed appointments can be reviewed.`
- **403**: `Only the student assigned to this appointment can review it.`
- **404**: `Appointment not found.`
- **409**: `This appointment already has a review.`
