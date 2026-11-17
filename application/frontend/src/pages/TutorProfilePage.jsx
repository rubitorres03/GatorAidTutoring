import { Link, useParams } from "react-router-dom";
import { tutors } from "../data/mockTutors";
import "../stylesheet/TutorProfilePage.css";

function TutorProfilePage() {
  const { id } = useParams();

  const tutor = tutors.find(
    (item) => String(item.id) === String(id)
  );

  if(!tutor) {
    return (
      <main className="tutor-profile-page">
        <h1>Tutor Not Found</h1>
        <Link to="/listings">Back to Explore</Link>
      </main>
    );
  }

  return (
    <main className="tutor-profile-page">
      <div className="tutor-profile-container">
        <h1>{tutor.name}</h1>
        <p>{tutor.major}</p>

        <section>
          <h2>About This Tutor</h2>
          <p>{tutor.bio}</p>
        </section>

        <section>
          <h2>Tutor Information</h2>
          <p>Session Modality: Online and In Person</p>
        </section>

        <div className="tutor-profile-actions">
          <Link to={`/messages/new/${tutor.id}`}>
            Message Tutor
          </Link>

          <Link to="/listings">
            Back to Explore
          </Link>
        </div>
      </div>
    </main>
  );
}

export default TutorProfilePage;