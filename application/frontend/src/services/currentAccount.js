// The id of the logged-in account, or null for a logged-out visitor.
//
// The server keeps the session in an httpOnly cookie that JavaScript cannot
// read, so the login page stores the account id here after a successful
// login. The services that still read mock data use this id to pick the
// account's rows. syncCurrentAccount() checks the id against the server
// session, so an expired cookie logs the page out as well.

const STORAGE_KEY = "gatoraid-account-id";
const CHANGE_EVENT = "gatoraid-account-change";

export function getCurrentAccountId() {
    const saved = Number(window.localStorage.getItem(STORAGE_KEY));
    return Number.isInteger(saved) && saved > 0 ? saved : null;
}

export function setCurrentAccountId(accountId) {
    window.localStorage.setItem(STORAGE_KEY, String(accountId));
    window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function clearCurrentAccountId() {
    window.localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event(CHANGE_EVENT));
}

// Asks the server who is logged in and updates the stored id to match.
// A network error leaves the stored id as it is.
export async function syncCurrentAccount() {
    try {
        const response = await fetch("/api/auth/me", { credentials: "include" });

        if (response.status === 401) {
            if (getCurrentAccountId() !== null) {
                clearCurrentAccountId();
            }
            return;
        }

        if (response.ok) {
            const { account } = await response.json();
            if (account && account.account_id !== getCurrentAccountId()) {
                setCurrentAccountId(account.account_id);
            }
        }
    } catch {
        // Server unreachable: keep the stored id
    }
}

// Calls `callback` whenever the logged-in account changes, in this tab or in
// another tab of the same site. CHANGE_EVENT only reaches the tab that
// dispatched it; the browser fires "storage" in every other tab when the
// stored id changes, so logging in or out anywhere updates every open tab.
// Returns an unsubscribe function.
export function onCurrentAccountChange(callback) {
    function onStorage(event) {
        // event.key is null when the whole storage was cleared
        if (event.key === STORAGE_KEY || event.key === null) {
            callback();
        }
    }

    window.addEventListener(CHANGE_EVENT, callback);
    window.addEventListener("storage", onStorage);
    return () => {
        window.removeEventListener(CHANGE_EVENT, callback);
        window.removeEventListener("storage", onStorage);
    };
}

// Checks the stored id against the server session now, and again each time
// the tab becomes visible, so a session that expired while the tab was in the
// background logs the page out when the user comes back to it.
// Returns a function that stops the checks.
export function watchServerSession() {
    function onVisibilityChange() {
        if (document.visibilityState === "visible") {
            syncCurrentAccount();
        }
    }

    syncCurrentAccount();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
}
