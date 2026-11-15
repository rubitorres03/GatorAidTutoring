import { Link } from "react-router-dom";

function LoginPage() {
  return (
    <main>
      <h1>Log In</h1>
      <p>scaffolding, not finished</p>

      <Link to="/dashboard">
        <button>Log In</button>
      </Link>

      <Link to="/register">
        <button>Register</button>
      </Link>
    </main>
  );
}

export default LoginPage;