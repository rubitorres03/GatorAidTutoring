import useThreeEntryScroll from "../hooks/useThreeEntryScroll";
import Loading from "../components/Loading";
import { useEffect, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import "../stylesheet/Dashboard.css";
import StudentDashboard from "../components/StudentDashboard";
import TutorDashboard from "../components/TutorDashboard";
import { useCurrentAccountId } from "../services/useCurrentAccountId";
import { getMyTutorProfile } from "../services/profileService";

function Dashboard() {
    useThreeEntryScroll(
        ".student-dashboard .session-list, " +
        ".student-dashboard .tutor-session-groups, " +
        ".dashboard-messages .message-inbox"
    );

    const [searchParams, setSearchParams] = useSearchParams();
    let activeView = "student";
    if (searchParams.get("view") === "tutor") {
        activeView = "tutor";
    }

    function setActiveView(view) {
        const nextParams = new URLSearchParams(searchParams);
        if (view === "tutor") {
            nextParams.set("view", "tutor");
        } else {
            nextParams.delete("view");
        }
        setSearchParams(nextParams, { replace: true });
    }
    const accountId = useCurrentAccountId();

    // Only accounts with a tutor profile get the Tutor Dashboard.
    // `checked` remembers which account the answer belongs to, so a stale
    // answer from a previously logged-in account is never used. `failed` is set
    // when the lookup itself errored, in which case the student view is shown.
    const [checked, setChecked] = useState({ accountId: null, isTutor: false, failed: false });

    useEffect(() => {
        if (accountId === null) {
            return undefined;
        }

        let active = true;
        getMyTutorProfile()
            .then((profile) => ({ accountId, isTutor: profile !== null, failed: false }))
            .catch(() => ({ accountId, isTutor: false, failed: true }))
            .then((result) => {
                if (active) {
                    setChecked(result);
                }
            });
        return () => {
            active = false;
        };
    }, [accountId]);

    // The dashboard belongs to an account, so a logged-out visitor is sent to log in
    if (accountId === null) {
        return <Navigate to="/login" replace />;
    }

    const isCurrent = checked.accountId === accountId;
    const isTutor = isCurrent && checked.isTutor;
    const lookupFailed = isCurrent && checked.failed;
    const view = isTutor ? activeView : "student";

    if (activeView === "tutor" && !isCurrent) {
        return (
            <main className="student-dashboard">
                <Loading />
            </main>
        );
    }

    return (
        <main className="student-dashboard">

            <section className="dashboard-header-hero">
                <div className="student-dashboard-hero-content">
                    <span className="dashboard-eyebrow">
                        {view === "student" ? "STUDENT" : "TUTOR"}
                </span>

            <h1>{view === "student" ? "Student Dashboard" : "Tutor Dashboard"}</h1>

            <p>
                {view === "student"
                ? "Manage your tutoring sessions, requests, and academic journey."
            : "Manage your tutor listings, sessions, and student requests."}
            </p>
        </div>
            </section>

            {lookupFailed && (
                <p className="dashboard-loading" role="alert">
                    We could not check your tutor profile, so only the student dashboard is shown.
                    If you are a tutor, log in or refresh the page.
                </p>
            )}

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

            {/* `key` remounts the view so it reloads when a different account logs in */}
            {view === "student"
                ? <StudentDashboard key={accountId} />
                : <TutorDashboard key={accountId} />}
        </main>
    );
}
export default Dashboard;
