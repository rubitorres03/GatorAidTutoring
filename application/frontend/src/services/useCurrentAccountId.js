import { useSyncExternalStore } from "react";
import { getCurrentAccountId, onCurrentAccountChange } from "./currentAccount";

// The logged-in account id (null for a guest). Components using this
// re-render when someone logs in or out.
export function useCurrentAccountId() {
    return useSyncExternalStore(onCurrentAccountChange, getCurrentAccountId);
}
