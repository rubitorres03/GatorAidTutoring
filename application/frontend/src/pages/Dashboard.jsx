import { useEffect, useState } from "react";
import "../stylesheet/Dashboard.css";
import StudentDashboard from "../components/StudentDashboard";
import TutorDashboard from "../components/TutorDashboard";
import { DemoAccountSwitcher } from "../components/DashboardParts";
import { getCurrentAccountId, onCurrentAccountChange } from "../services/currentAccount";

function Dashboard() {
    const [activeView, setActiveView] = useState("student");
    const [accountId, setAccountId] = useState(getCurrentAccountId);

    // Reload both views when the demo account changes
    useEffect(() => onCurrentAccountChange(() => setAccountId(getCurrentAccountId())), []);

    return (
        <main className="student-dashboard">

            <section className="dashboard-header">
            <h1>{activeView === "student" ? "Student Dashboard" : "Tutor Dashboard"}</h1>

            <p>Welcome to your GatorAid dashboard!</p>
            </section>

            <DemoAccountSwitcher accountId={accountId} />

            <div className="profile-view-toggle">
                <button
                    type="button"
                    className={activeView === "student" ? "active" : ""}
                    onClick={() => setActiveView("student")}
                    aria-pressed={activeView === "student"}>
                    Student Dashboard
                </button>

                <button
                    type="button"
                    className={activeView === "tutor" ? "active" : ""}
                    onClick={() => setActiveView("tutor")}
                    aria-pressed={activeView === "tutor"}>
                    Tutor Dashboard
                </button>
            </div>

            {/* `key` remounts the view so it reloads for a newly selected account */}
            {activeView === "student"
                ? <StudentDashboard key={accountId} />
                : <TutorDashboard key={accountId} />}
        </main>
    );
}
export default Dashboard;
