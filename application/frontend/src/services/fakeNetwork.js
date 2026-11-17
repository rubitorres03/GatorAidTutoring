// Waits a little so loading and "Saving..." states are visible, like a real request.
export function fakeNetworkDelay(ms = 400) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

// Current date and time as "YYYY-MM-DD HH:MM:SS" (the DATETIME format)
export function nowDateTime() {
    const now = new Date();
    const time = now.toTimeString().slice(0, 8);
    return `${now.toLocaleDateString("en-CA")} ${time}`;
}
