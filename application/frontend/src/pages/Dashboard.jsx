import { useEffect, useState } from "react";
import "../stylesheet/Dashboard.css";
import StudentDashboard from "../components/StudentDashboard";
import TutorDashboard from "../components/TutorDashboard";
import { DemoAccountSwitcher } from "../components/DashboardParts";
import { getCurrentAccountId, onCurrentAccountChange } from "../services/currentAccount";
import { getMyTutorProfile } from "../services/profileService";

function Dashboard() {
    const [activeView, setActiveView] = useState("student");
    const [accountId, setAccountId] = useState(getCurrentAccountId);

    // Reload both views when the demo account changes
    useEffect(() => onCurrentAccountChange(() => setAccountId(getCurrentAccountId())), []);

    // Only accounts with a tutor profile get the Tutor Dashboard.
    // `checked` remembers which account the answer belongs to, so a stale
    // answer from the previous demo account is never used.
    const [checked, setChecked] = useState({ accountId: null, isTutor: false });

    useEffect(() => {
        let active = true;
        getMyTutorProfile().then((profile) => {
            if (active) {
                setChecked({ accountId, isTutor: profile !== null });
            }
        });
        return () => {
            active = false;
        };
    }, [accountId]);

    const isTutor = checked.accountId === accountId && checked.isTutor;
    const view = isTutor ? activeView : "student";

    return (
        <main className="student-dashboard">

            <section className="dashboard-header">
            <h1>{view === "student" ? "Student Dashboard" : "Tutor Dashboard"}</h1>

            <p>Welcome to your GatorAid dashboard!</p>
            </section>

            <DemoAccountSwitcher accountId={accountId} />

            {isTutor && (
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
            )}

            {/* `key` remounts the view so it reloads for a newly selected account */}
            {view === "student"
                ? <StudentDashboard key={accountId} />
                : <TutorDashboard key={accountId} />}
        </main>
    );
}
export default Dashboard;
