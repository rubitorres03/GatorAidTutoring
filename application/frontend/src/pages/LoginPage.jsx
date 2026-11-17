import { Link } from "react-router-dom";
import "../stylesheet/AuthPages.css";

function LoginPage() {
    return (
        <main className="auth-page">
            <section className="auth-panel">
                <h1>Log In</h1>
                <p>scaffolding, not finished</p>

                <div className="auth-actions">
                    <Link className="auth-action auth-action-primary" to="/dashboard">
                        Log In
                    </Link>
                    <Link className="auth-action auth-action-secondary" to="/register">
                        Register
                    </Link>
                </div>
            </section>
        </main>
    );
}

export default LoginPage;
