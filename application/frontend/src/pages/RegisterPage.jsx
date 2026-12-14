import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../stylesheet/RegisterPage.css";

// The backend's rule for registration emails: no spaces, one @, and the
// address ends in @sfsu.edu. Checked after trimming and lowercasing.
const SFSU_EMAIL = /^[^\s@]+@sfsu\.edu$/;

function RegisterPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    major: "",
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    // Catch a non-SFSU email here instead of waiting for the server to reject it
    if (!SFSU_EMAIL.test(form.email.trim().toLowerCase())) {
      setError("Enter your SFSU email, ending in @sfsu.edu.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Registration failed.");
      }

      navigate("/login", {
        state: {
          registrationSuccess: true,
        },
      });
    } catch (err) {
      setError(err.message || "Unable to register. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
      <main className="register-page">
        <div className="register-header">
          <h1>Register an Account</h1>
        </div>
        <div className="register-container">
          <form className="auth-form" onSubmit={handleSubmit}>
            <h2>Register</h2>

            <label htmlFor="register-name">Name</label>
            <input
                type="text"
                id="register-name"
                name="name"
                placeholder="Enter your full name"
                value={form.name}
                onChange={handleChange}
                maxLength={50}
                required
            />

            <label htmlFor="register-major">Major</label>
            <input
                type="text"
                id="register-major"
                name="major"
                placeholder="Enter your major"
                value={form.major}
                onChange={handleChange}
                maxLength={100}
                required
            />

            <label htmlFor="register-email">Email</label>
            <input
                type="email"
                id="register-email"
                name="email"
                placeholder="Enter your SFSU email"
                value={form.email}
                onChange={handleChange}
                required
            />

            <label htmlFor="register-password">Password</label>
            <input
                type="password"
                id="register-password"
                name="password"
                placeholder="Enter your password"
                value={form.password}
                onChange={handleChange}
                minLength={8}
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
              {submitting ? "Creating Account..." : "Create Account"}
            </button>
          </form>
          <Link to="/login" className="register-footer">Already have an account? Log in</Link>
        </div>
      </main>
  );
}

export default RegisterPage;