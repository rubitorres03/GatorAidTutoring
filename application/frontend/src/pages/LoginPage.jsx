import { Link } from "react-router-dom";
import "../stylesheet/LoginPage.css";

function LoginPage() {
  return (
    <main className="login-page">
      <div className="login-container">
        <h1>Welcome!</h1>

        <p className="login-intro">
          Enter your information to log into an existing account
          or register a new account.
        </p>

          <div className="auth-forms">
          {/* Login Block */}
          <form className="auth-form">
            <h2>Login</h2>

            <label htmlFor="login-email">Email</label>

            <input
              type="text"
              id="login-email"
              name="login-email"
              placeholder="Enter your SFSU email"
              required
            />

            <label htmlFor="login-password">Password</label>

            <input
              type="password"
              id="login-password"
              name="login-password"
              placeholder="Enter your password"
              required
            />

            <Link to="/dashboard" className="auth-button">
              Login
            </Link>
          </form>
        </div>
        <Link to="/register" className="register-link"> Click here to create an account</Link>
      </div>
    </main>
  );
}

export default LoginPage;
