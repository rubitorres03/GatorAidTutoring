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

// Calls `callback` whenever the logged-in account changes. Returns an unsubscribe function.
export function onCurrentAccountChange(callback) {
    window.addEventListener(CHANGE_EVENT, callback);
    return () => window.removeEventListener(CHANGE_EVENT, callback);
}
