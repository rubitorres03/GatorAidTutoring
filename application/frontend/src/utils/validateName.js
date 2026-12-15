// The backend's rule for account names: words of letters from any alphabet
// (accented letters included), joined by a single space, hyphen or
// apostrophe. Both the straight ' and the curly ’ that phone keyboards type
// are allowed. Digits and symbols are not. Checked after trimming.
const NAME_PATTERN = /^[\p{L}\p{M}]+(?:[ '’-][\p{L}\p{M}]+)*$/u;

export const NAME_MAX = 50;

export const NAME_ERROR = "Use letters, spaces, hyphens and apostrophes only in your name.";

// True for a name of 1-50 characters after trimming that fits the rule
export function isValidName(text) {
    const name = text.trim();
    return name.length > 0 && name.length <= NAME_MAX && NAME_PATTERN.test(name);
}
