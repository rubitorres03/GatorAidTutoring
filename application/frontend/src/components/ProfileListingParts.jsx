import "../stylesheet/ProfileListing.css";

// Shared page header for profiles and listings.
export function DetailHeader({ title, subtitle, eyebrow }) {
    if (eyebrow) {
        return (
            <header className="profile-header-hero">
                <div className="profile-hero-content">
                    <span className="profile-eyebrow">
                        {eyebrow}
                    </span>
                    <h1>{title}</h1>
                    <p>{subtitle}</p>
                </div>
            </header>
        );
    }

    return (
        <header className="detail-header">
            <h1>{title}</h1>
            <p>{subtitle}</p>
        </header>
    );
}


// Displays the profile picture and personal information.
export function ProfileIdentity({ name, major, picture, children, title, headerDetails, approvalStatus }) {
    const displayName = name || "Not specified";
    const initial = (name || "User").charAt(0).toUpperCase();
    const heading = title || displayName;

    return (
        <div className="detail-identity">

            <div className="detail-avatar">
                {picture && (
                    <img src={picture} alt={`${displayName}'s profile`}/>
                )}

                {!picture && (
                    <span aria-hidden="true">
                        {initial}
                    </span>
                )}
            </div>

            <div className="detail-identity-info">
                <div className="detail-identity-name">
                    <h2>{heading}</h2>
                    {approvalStatus && (
                        <span className={`detail-approval-badge ${String(approvalStatus).toLowerCase()}`}>
                            {approvalStatus}
                        </span>
                    )}
                </div>

                {title && (
                    <p className="detail-major">Tutor: {displayName}</p>
                )}

                {major && (
                    <p className="detail-major">{major}</p>
                )}

                <p>San Francisco State University</p>

                {children}
            </div>

            {headerDetails && (
                <div className="detail-header-details">
                    {headerDetails}
                </div>
            )}

        </div>
    );
}


// Displays information such as email, account role, and modality.
export function DetailInformation({ items }) {
    return (
        <dl className="detail-information">

            {items.map(([label, value]) => (
                <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value || "Not specified"}</dd>
                </div>
            ))}

        </dl>
    );
}


// Displays a profile biography or listing description.
export function DetailDescription({ title, description }) {
    return (
        <section className="detail-description">
            <h2>{title}</h2>

            <p>
                {description || "No description provided."}
            </p>
        </section>
    );
}


// Displays courses associated with a profile or listing.
export function CourseList({ title, courses }) {
    let courseContent;

    if (!Array.isArray(courses)) {
        courseContent = (
            <p className="detail-empty">
                Course information unavailable.
            </p>
        );
    } else if (courses.length === 0) {
        courseContent = (
            <p className="detail-empty">
                No courses specified.
            </p>
        );
    } else {
        courseContent = (
            <ul className="detail-courses">

                {courses.map((course, index) => {
                    const courseCode = String(course.code || "");
                    const codeParts = courseCode.split(" ");

                    const department = codeParts[0];
                    const courseNumber = codeParts.slice(1).join(" ");
                    const courseName = course.name || course.code || "Course";

                    let courseKey = course.course_id;

                    if (courseKey === null || courseKey === undefined) {
                        courseKey = index;
                    }

                    return (
                        <li key={courseKey} className="detail-course">
                            <div>
                                <small>{department}</small>
                                <strong>{courseNumber}</strong>
                            </div>

                            <span>{courseName}</span>
                        </li>
                    );
                })}

            </ul>
        );
    }

    return (
        <section className="detail-card">
            <h2>{title}</h2>
            {courseContent}
        </section>
    );
}


// Displays tags associated with a profile or listing.
export function TagList({ title, tags }) {
    let tagContent;

    if (!Array.isArray(tags)) {
        tagContent = (
            <p className="detail-empty">
                Tag information unavailable.
            </p>
        );
    } else if (tags.length === 0) {
        tagContent = (
            <p className="detail-empty">
                No tags specified.
            </p>
        );
    } else {
        tagContent = (
            <ul className="detail-tags">

                {tags.map((tag, index) => {
                    let tagKey = tag.tag_id;

                    if (tagKey === null || tagKey === undefined) {
                        tagKey = index;
                    }

                    return (
                        <li key={tagKey}>
                            {tag.name || String(tag)}
                        </li>
                    );
                })}

            </ul>
        );
    }

    return (
        <section className="detail-tag-section">
            <h2>{title}</h2>

            {tagContent}
        </section>
    );
}


// Separates regular tags from accommodation tags.
export function splitTags(tags) {
    if (!Array.isArray(tags)) {
        return [undefined, undefined];
    }

    const regularTags = [];
    const accommodationTags = [];

    let allTagsHaveCategories = true;

    for (const tag of tags) {
        const category = String(tag.category || "").trim().toLowerCase();

        if (!tag.category) {
            allTagsHaveCategories = false;
        }

        if (category === "accommodation" || category === "accommodations") {
            accommodationTags.push(tag);
        } else {
            regularTags.push(tag);
        }
    }

    if (!allTagsHaveCategories) {
        return [regularTags, undefined];
    }

    return [regularTags, accommodationTags];
}