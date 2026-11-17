import { Link } from "react-router-dom";
import "../stylesheet/AuthPages.css";

function RegisterPage() {
    return (
        <main className="auth-page">
            <section className="auth-panel">
                <h1>Register</h1>
                <p>scaffolding, not finished</p>

                <div className="auth-actions">
                    <Link className="auth-action auth-action-primary" to="/dashboard">
                        Create Account
                    </Link>
                    <Link className="auth-action auth-action-secondary" to="/login">
                        Back to Login
                    </Link>
                </div>
            </section>
        </main>
    );
}

export default RegisterPage;
