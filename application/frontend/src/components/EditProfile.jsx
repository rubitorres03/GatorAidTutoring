import { useEffect, useRef, useState } from "react";
import MultiSelectDropdown from "./MultiSelectDropdown";
import { DetailHeader, ProfileIdentity, CourseList, TagList } from "./ProfileListingParts";
import { saveAccountProfile, saveTutorProfile, uploadProfilePicture, removeProfilePicture} from "../services/profileService";
import { isValidName, NAME_ERROR, NAME_MAX } from "../utils/validateName";

function toggleSelection(setIds, id) {
    setIds((ids) => {
        if (ids.includes(id)) {
            return ids.filter((selectedId) => selectedId !== id);
        }
        return [...ids, id];
    });
}

function isAccommodation(tag) {
    const category = String(tag.category || "").trim().toLowerCase();
    return category === "accommodation" || category === "accommodations";
}

function EditProfile({ profile, tutorProfile, options, isTutor, picture, onAccountSave, onTutorSave, onPictureSave, onClose }) {
    const pictureInputRef = useRef(null);

    let initialBio = profile.account_bio || "";
    let initialModality = "";
    let initialCourseIds;
    let initialTagIds;

    if (isTutor) {
        initialBio = tutorProfile.tutor_profile_bio || "";
        initialModality = tutorProfile.session_modality;
        initialCourseIds = tutorProfile.course_ids;
        initialTagIds = tutorProfile.tag_ids;
    } else {
        initialCourseIds = profile.courses.map((course) => course.course_id);
        initialTagIds = profile.tags.map((tag) => tag.tag_id);
    }

    const [name, setName] = useState(profile.name || "");
    const [major, setMajor] = useState(profile.major || "");
    const [bio, setBio] = useState(initialBio);
    const [modality, setModality] = useState(initialModality);
    const [courseIds, setCourseIds] = useState(initialCourseIds);
    const [tagIds, setTagIds] = useState(initialTagIds);

    const [pictureFile, setPictureFile] = useState(null);
    const [shouldRemovePicture, setShouldRemovePicture] = useState(false);
    const [picturePreview, setPicturePreview] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!pictureFile) {
            setPicturePreview("");
            return;
        }
        const url = URL.createObjectURL(pictureFile);
        setPicturePreview(url);
        return () => URL.revokeObjectURL(url);
    }, [pictureFile]);

    let title = "Edit Student Profile";
    let bioTitle = "About Me";
    let courseTitle = "My Courses";
    let tagTitle = "My Tags";
    let accommodationTitle = "Accommodations";

    if (isTutor) {
        title = "Edit Tutor Profile";
        bioTitle = "Tutor Biography";
        courseTitle = "Courses Offered";
        tagTitle = "Tutor Tags";
        accommodationTitle = "Accommodations Offered";
    }

    let displayPicture = picture;

    if (shouldRemovePicture) {
        displayPicture = null;
    }
    if (pictureFile) {
        displayPicture = picturePreview;
    }

    const selectedCourses = options.courses.filter((course) => courseIds.includes(course.course_id));
    const regularTags = options.tags.filter((tag) => !isAccommodation(tag));
    const accommodationTags = options.tags.filter(isAccommodation);
    const selectedRegularTags = regularTags.filter((tag) => tagIds.includes(tag.tag_id));
    const selectedAccommodations = accommodationTags.filter((tag) => tagIds.includes(tag.tag_id));

    const courseOptions = options.courses.map((course) => ({
        id: course.course_id,
        label: `${course.code} - ${course.name}`
    }));

    const tagOptions = regularTags.map((tag) => ({
        id: tag.tag_id,
        label: tag.name,
        group: tag.category
    }));

    const accommodationOptions = accommodationTags.map((tag) => ({
        id: tag.tag_id,
        label: tag.name
    }));

    const selectedRegularTagIds = selectedRegularTags.map((tag) => tag.tag_id);
    const selectedAccommodationIds = selectedAccommodations.map((tag) => tag.tag_id);

    function handlePictureChange(event) {
        const selected = event.target.files[0];
        if (!selected) {
            return;
        }
        const validType = ["image/jpeg", "image/png"].includes(selected.type);
        const maxSize = 10 * 1024 * 1024;

        if (!validType || selected.size > maxSize) {
            setError("Choose a JPEG or PNG picture no larger than 10 MB.");
            event.target.value = "";
            return;
        }
        setError("");
        setShouldRemovePicture(false);
        setPictureFile(selected);
    }

    function handleRemovePicture() {
        setPictureFile(null);
        setShouldRemovePicture(true);
        if (pictureInputRef.current) {
            pictureInputRef.current.value = "";
        }
    }

    async function saveTutorDetails() {
        const savedTutor = await saveTutorProfile({
            tutor_profile_bio: bio,
            session_modality: modality,
            course_ids: courseIds,
            tag_ids: tagIds
        });

        onTutorSave(savedTutor);
    }

    async function saveStudentDetails() {
        const savedProfile = await saveAccountProfile({
            name,
            major,
            account_bio: bio,
            course_ids: courseIds,
            tag_ids: tagIds
        });

        onAccountSave(savedProfile);
    }

    async function savePictureChanges() {
        if (pictureFile) {
            const updatedProfile = await uploadProfilePicture(pictureFile);
            onPictureSave(updatedProfile);
        } else if (shouldRemovePicture && picture) {
            const updatedProfile = await removeProfilePicture();
            onPictureSave(updatedProfile);
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (isSaving) {
            return;
        }

        // The account profile fields follow the same rules as registration
        if (!isTutor) {
            if (!isValidName(name)) {
                setError(NAME_ERROR);
                return;
            }

            if (!major.trim()) {
                setError("Enter your major.");
                return;
            }
        }

        setIsSaving(true);
        setError("");

        let studentDetailsSaved = false;

        try {
            if (isTutor) {
                await saveTutorDetails();
            } else {
                await saveStudentDetails();
                studentDetailsSaved = true;
                await savePictureChanges();
            }

            onClose();
        } catch (saveError) {
            let message = saveError.message || "Unable to save your profile.";

            if (studentDetailsSaved) {
                message = `Profile details were saved, but the picture change failed. ${message}`;
            }

            setError(message);
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <main className="detail-page">
            <DetailHeader title={title} subtitle="Update your GatorAid profile!" />
            <form className="detail-container detail-edit-form" onSubmit={handleSubmit}>
                
                <fieldset className="detail-edit-fields" disabled={isSaving}>

                    <section className="detail-card detail-combined">

                        <ProfileIdentity name={name} major={major} picture={displayPicture}>
                            {!isTutor && (
                                <div className="detail-edit-actions">
                                    <input
                                        ref={pictureInputRef}
                                        type="file"
                                        accept="image/jpeg,image/png"
                                        onChange={handlePictureChange}
                                        aria-label="Choose profile picture"
                                        hidden
                                    />
                                    <button
                                        type="button"
                                        className="detail-button"
                                        onClick={() => pictureInputRef.current.click()}
                                    >
                                        Upload Picture
                                    </button>
                                    {displayPicture && (
                                        <button type="button" className="detail-secondary" onClick={handleRemovePicture}>
                                            Remove Picture
                                        </button>
                                    )}
                                </div>
                            )}
                        </ProfileIdentity>
                        <div className="detail-body">

                            <div className="detail-information detail-edit-information">
                                {!isTutor && (
                                    <>
                                        <label>Full Name
                                            <input
                                                value={name}
                                                onChange={(event) => setName(event.target.value)}
                                                required
                                                maxLength={NAME_MAX}
                                            />
                                        </label>

                                        <label>Major
                                            <input
                                                value={major}
                                                onChange={(event) => setMajor(event.target.value)}
                                                required
                                                maxLength={100}
                                            />
                                        </label>

                                        <label>SFSU Email
                                            <input value={profile.sfsu_email} readOnly />
                                        </label>

                                        <label>Account Role
                                            <input value={profile.role} readOnly />
                                        </label>
                                    </>
                                )}
                                {isTutor && (
                                    <>
                                        <label>Application Status
                                            <input value={tutorProfile.approval_status} readOnly />
                                        </label>

                                        <label>Session Modality
                                            <select
                                                value={modality}
                                                onChange={(event) => setModality(event.target.value)}
                                                required
                                            >
                                                {options.modalities.map((item) => <option key={item}>{item}</option>)}
                                            </select>

                                        </label>
                                    </>
                                )}
                            </div>

                            <section className="detail-description">
                                <h2><label htmlFor="edit-profile-bio">{bioTitle}</label></h2>
                                <textarea
                                    id="edit-profile-bio"
                                    value={bio}
                                    maxLength={500}
                                    required={isTutor}
                                    onChange={(event) => setBio(event.target.value)}
                                    rows={4}
                                />
                                <p className="detail-edit-count">{bio.length}/500</p>
                            </section>

                        </div>
                    </section>

                    <div className="detail-grid">

                        <section className="detail-card detail-edit-selection">
                            <h2 id="edit-courses-label">{courseTitle}</h2>
                            <MultiSelectDropdown
                                labelId="edit-courses-label"
                                placeholder="Select Courses"
                                items={courseOptions}
                                selected={courseIds}
                                onToggle={(id) => toggleSelection(setCourseIds, id)}
                            />
                            <CourseList title="Selected Courses" courses={selectedCourses} />
                        </section>

                        <section className="detail-card detail-edit-selection">
                            <h2 id="edit-tags-label">{tagTitle}</h2>
                            <MultiSelectDropdown
                                labelId="edit-tags-label"
                                placeholder="Select Tags"
                                items={tagOptions}
                                selected={selectedRegularTagIds}
                                onToggle={(id) => toggleSelection(setTagIds, id)}
                            />
                            <TagList title="Selected Tags" tags={selectedRegularTags} />
                            <h2 id="edit-accommodations-label">{accommodationTitle}</h2>
                            <MultiSelectDropdown
                                labelId="edit-accommodations-label"
                                placeholder="Select Accommodations"
                                items={accommodationOptions}
                                selected={selectedAccommodationIds}
                                onToggle={(id) => toggleSelection(setTagIds, id)}
                            />
                            <TagList title="Selected Accommodations" tags={selectedAccommodations} />
                        </section>

                    </div>
                </fieldset>

                <div className="detail-edit-footer">
                    {error && <p role="alert" className="detail-edit-error">{error}</p>}
                    <div className="detail-edit-actions">
                        <button type="button" className="detail-secondary" disabled={isSaving} onClick={onClose}>Cancel</button>
                        <button type="submit" className="detail-button" disabled={isSaving}>
                            {!isSaving && "Save Changes"}
                            {isSaving && "Saving..."}
                        </button>
                    </div>
                </div>
            </form>
        </main>
    );
}

export default EditProfile;
