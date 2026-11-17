import { Link } from "react-router-dom";
import "../stylesheet/ProfileActions.css";

function EditProfilePage() {
    return (
        <main className="profile-action-page">
            <section className="profile-action-panel">
                <h1>Edit Profile</h1>
                <p>scaffolding, not finished</p>

                <form className="profile-action-form" onSubmit={(event) => event.preventDefault()}>
                    <label htmlFor="edit-profile-name">Name:</label>
                    <input id="edit-profile-name" type="text" placeholder="John Smith" />

                    <label htmlFor="edit-profile-bio">Bio:</label>
                    <textarea id="edit-profile-bio" placeholder="Say something about yourself!" rows={5} />

                    <div className="profile-action-buttons">
                        <button type="submit" className="profile-action-primary">Save Changes</button>
                        <Link className="profile-action-secondary" to="/profile">Cancel</Link>
                    </div>
                </form>
            </section>
        </main>
    );
}

export default EditProfilePage;
