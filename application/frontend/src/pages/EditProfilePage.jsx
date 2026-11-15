import { Link } from "react-router-dom";

function EditProfilePage() {
  return (
    <main>
      <h1>Edit Profile</h1>
      <p>scaffolding, not finished</p>

      <form>
        <label>
          Name:
          <input placeholder="John Smith" />
        </label>

        <br />

        <label>
          Bio:
          <textarea placeholder="Say something about yourself!" />
        </label>

        <br />

        <button type="submit">Save Changes</button>
      </form>

      <Link to="/profile">
        <button>Cancel</button>
      </Link>
    </main>
  );
}

export default EditProfilePage;