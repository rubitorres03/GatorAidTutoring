import { Link, useParams } from "react-router-dom";
import "../stylesheet/TutorListingPage.css";

function TutorListingPage() {
    const { id } = useParams();

    return (
        <main className="tutor-listing-page">
            <section className="tutor-listing-panel">
                <h1>Tutor Listing</h1>
                <p>scaffolding, not finished</p>
                <p>Listing ID: {id}</p>
                <p>Tutor listing details will go here.</p>

                <div className="tutor-listing-actions">
                    <Link className="tutor-listing-action" to={`/messages/new/${id}`}>
                        Message Tutor
                    </Link>

                    <Link className="tutor-listing-action" to={`/listings/${id}/rate`}>
                        Rate Tutor
                    </Link>

                    <Link className="tutor-listing-action tutor-listing-action-secondary" to="/listings">
                        Back to Search
                    </Link>
                </div>
            </section>
        </main>
    );
}

export default TutorListingPage;
