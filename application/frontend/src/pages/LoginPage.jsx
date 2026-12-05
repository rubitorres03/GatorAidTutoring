
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../stylesheet/LoginPage.css";

function LoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to log in.");
      }

      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
      <main className="login-page">
        <div className="login-container">
          <h1>Welcome!</h1>

          <p className="login-intro">
            Enter your information to log into an existing account
            or register a new account.
          </p>

          <div className="auth-forms">
            <form className="auth-form" onSubmit={handleSubmit}>
              <h2>Login</h2>

              <label htmlFor="login-email">Email</label>
              <input
                  type="email"
                  id="login-email"
                  name="email"
                  placeholder="Enter your SFSU email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="username"
                  required
              />

              <label htmlFor="login-password">Password</label>
              <input
                  type="password"
                  id="login-password"
                  name="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
              />

              {error && (
                  <p role="alert" style={{ color: "#b91c1c" }}>
                    {error}
                  </p>
              )}

              <button
                  type="submit"
                  className="auth-button"
                  disabled={submitting}
              >
                {submitting ? "Logging in..." : "Login"}
              </button>
            </form>
          </div>

          <Link to="/register" className="register-link">
            Click here to create an account
          </Link>
        </div>
      </main>
  );
}

export default LoginPage;