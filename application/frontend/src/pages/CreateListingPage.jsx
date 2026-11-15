import { Link } from "react-router-dom";

function CreateListingPage() {
  return (
    <main>
      <h1>Create Tutor Listing</h1>
      <p>scaffolding, not finished</p>

      <form>
        <label>
          Title:
          <input placeholder="CSC 101 Tutoring" />
        </label>

        <br />

        <label>
          Description:
          <textarea placeholder="Describe your tutoring services." />
        </label>

        <br />

        <label>
          Category:
          <input placeholder="Computer Science" />
        </label>

        <br />

        <label>
          Price:
          <input type="number" placeholder="0" />
        </label>

        <br />

        <button type="submit">Submit Listing</button>
      </form>

      <Link to="/dashboard">
        <button>Cancel</button>
      </Link>
    </main>
  );
}

export default CreateListingPage;