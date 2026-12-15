import MajorSelector from "../components/MajorSelector";
import { MAJORS } from "../data/majors";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import TermsDialog from "../components/TermsDialog";
import { isValidName, NAME_ERROR, NAME_MAX } from "../utils/validateName";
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
    terms_accepted: false,
  });

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  function handleChange(event) {
    const { name, type, value, checked } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox"
        ? checked
        : name === "name"
          ? value.replace(/(^|[\s'’-])(\p{L})/gu,
              (_, prefix, letter) => prefix + letter.toUpperCase())
          : value,
    }));

    // An error describes the form as it was submitted, so it is cleared as
    // soon as any field changes. Otherwise it stays on screen when the browser
    // blocks the next submit (for example the unchecked terms box), even
    // though the field it names has since been fixed.
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!isValidName(form.name)) {
      setError(NAME_ERROR);
      return;
    }

    // The browser's required check lets a major of only spaces through
    if (!MAJORS.includes(form.major)) {
      setError("Select a valid major.");
      return;
    }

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
                autoCapitalize="words"
                autoComplete="name"
                placeholder="Enter your full name"
                value={form.name}
                onChange={handleChange}
                maxLength={NAME_MAX}
                required
            />

            <label htmlFor="register-major">Major</label>
            <MajorSelector
                id="register-major"
                name="major"
                value={form.major}
                onChange={handleChange}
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

            {/* The checkbox is named by both the label and the link, so a
                screen reader reads "I agree to the Terms and Conditions" */}
            <div className="register-terms">
              <input
                  type="checkbox"
                  id="register-terms"
                  name="terms_accepted"
                  checked={form.terms_accepted}
                  onChange={handleChange}
                  aria-labelledby="register-terms-label register-terms-link"
                  required
              />
              <label id="register-terms-label" htmlFor="register-terms">
                I agree to the
              </label>
              <button
                  type="button"
                  id="register-terms-link"
                  className="register-terms-link"
                  onClick={() => setShowTerms(true)}
              >
                Terms and Conditions
              </button>
            </div>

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

        <TermsDialog open={showTerms} onClose={() => setShowTerms(false)} />
      </main>
  );
}

export default RegisterPage;