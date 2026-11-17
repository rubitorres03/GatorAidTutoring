// Who is "logged in" while there is no real login.
//
// The mock services ask this module for the current account id, the same
// way the real backend will read it from the session. The id is kept in
// localStorage so it survives page reloads. When login exists, delete this
// file and have the services rely on the server session instead.

const STORAGE_KEY = "gatoraid-demo-account-id";
const CHANGE_EVENT = "gatoraid-account-change";

// Account 2 (Maya Chen) is both a student and an approved tutor with
// requests waiting, so every page has something to show.
export const DEFAULT_ACCOUNT_ID = 2;

export function getCurrentAccountId() {
    const saved = Number(window.localStorage.getItem(STORAGE_KEY));
    return Number.isInteger(saved) && saved > 0 ? saved : DEFAULT_ACCOUNT_ID;
}

export function setCurrentAccountId(accountId) {
    window.localStorage.setItem(STORAGE_KEY, String(accountId));
    window.dispatchEvent(new Event(CHANGE_EVENT));
}

// Calls `callback` whenever the demo account changes. Returns an unsubscribe function.
export function onCurrentAccountChange(callback) {
    window.addEventListener(CHANGE_EVENT, callback);
    return () => window.removeEventListener(CHANGE_EVENT, callback);
}
