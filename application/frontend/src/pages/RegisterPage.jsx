
import { Link } from "react-router-dom";
import "../stylesheet/RegisterPage.css";

function RegisterPage() {
  return (
    <main className="register-page">
      <div className="register-header">
        <h1>Register an Account</h1>
      </div>
      <div className="register-container">
        {/* Register Block */}
        <form className="auth-form">
          <h2>Register</h2>

          <label htmlFor="register-name">Name</label>
          <input
            type="text"
            id="register-name"
            name="register-name"
            placeholder="Enter your full name"
            required
          />

          <label htmlFor="register-major">Major</label>
          <input
            type="text"
            id="register-major"
            name="register-major"
            placeholder="Enter your major"
            required
          />

          <label htmlFor="register-email">Email</label>
          <input
            type="email"
            id="register-email"
            name="register-email"
            placeholder="Enter your SFSU email"
            required
          />

          <label htmlFor="register-password">Password</label>
          <input
            type="password"
            id="register-password"
            name="register-password"
            placeholder="Enter your password"
            required
          />

          <Link to="/dashboard" className="auth-button">
            Create Account
          </Link>
        </form>
        <Link to="/login" className="register-footer">Already Have an Account?</Link>
      </div>
    </main>
  );
}

export default RegisterPage;
