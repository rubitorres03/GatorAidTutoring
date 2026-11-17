import { Link } from "react-router-dom";
import "../stylesheet/CreateListingPage.css";

function CreateListingPage() {
  return (
      <main className="create-listing-page">
        <section className="create-listing-panel">
          <h1>Create Tutor Listing</h1>
          <p className="create-listing-note">scaffolding, not finished</p>

          <form className="create-listing-form" onSubmit={(event) => event.preventDefault()}>
            <label>
              Title:
              <input type="text" placeholder="CSC 101 Tutoring" />
            </label>

            <label>
              Description:
              <textarea placeholder="Describe your tutoring services." rows={5} />
            </label>

            <label>
              Category:
              <input type="text" placeholder="Computer Science" />
            </label>

            <label>
              Price:
              <input type="number" placeholder="0" />
            </label>

            <div className="create-listing-actions">
              <button type="submit" className="create-listing-primary">Submit Listing</button>
              <Link to="/dashboard" className="create-listing-cancel">Cancel</Link>
            </div>
          </form>
        </section>
      </main>
  );
}

export default CreateListingPage;
