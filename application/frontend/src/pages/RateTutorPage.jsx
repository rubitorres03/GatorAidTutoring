import { Link, useParams } from "react-router-dom";
import "../stylesheet/ProfileActions.css";

function RateTutorPage() {
    const { id } = useParams();

    return (
        <main className="profile-action-page">
            <section className="profile-action-panel">
                <h1>Rate Tutor</h1>
                <p>scaffolding, not finished</p>
                <p>Rating page for tutor listing #{id}</p>

                <div className="profile-action-buttons">
                    <button type="button" className="profile-action-primary">Submit Rating</button>
                    <Link className="profile-action-secondary" to={`/listings/${id}`}>
                        Back to Tutor Listing
                    </Link>
                </div>
            </section>
        </main>
    );
}

export default RateTutorPage;
