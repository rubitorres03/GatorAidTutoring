import { Link } from "react-router-dom";

function RegisterPage() {
  return (
    <main>
      <h1>Register</h1>
      <p>scaffolding, not finished</p>

      <Link to="/dashboard">
        <button>Create Account</button>
      </Link>

      <Link to="/login">
        <button>Back to Login</button>
      </Link>
    </main>
  );
}

export default RegisterPage;