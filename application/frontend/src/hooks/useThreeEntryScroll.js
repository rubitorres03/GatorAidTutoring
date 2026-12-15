import { useEffect } from "react";

export default function useThreeEntryScroll(selector, enabled = true) {
    useEffect(() => {
        if (!enabled) return;

        let frame;
        const containers = new Set();

        function update(container) {
            const isInbox = container.classList.contains("message-inbox");

            const entries = isInbox
                ? container.querySelectorAll("tbody > tr")
                : Array.from(container.children);

            if (entries.length <= 3) {
                container.style.maxHeight = "none";
                return;
            }

            const third = entries[2].getBoundingClientRect();
            const bounds = container.getBoundingClientRect();
            const styles = getComputedStyle(container);

            const height =
                third.bottom - bounds.top +
                container.scrollTop +
                (parseFloat(styles.paddingBottom) || 0) +
                (parseFloat(styles.borderBottomWidth) || 0);

            container.style.maxHeight = `${Math.ceil(height)}px`;
        }

        const resizeObserver = new ResizeObserver(schedule);

        function refresh() {
            resizeObserver.disconnect();

            const current = new Set(document.querySelectorAll(selector));

            containers.forEach(container => {
                if (!current.has(container)) {
                    container.style.removeProperty("max-height");
                }
            });

            containers.clear();

            current.forEach(container => {
                containers.add(container);
                update(container);

                resizeObserver.observe(container);

                if (container.classList.contains("message-inbox")) {
                    container.querySelectorAll("thead, tbody > tr")
                        .forEach(entry => resizeObserver.observe(entry));
                } else {
                    Array.from(container.children)
                        .forEach(entry => resizeObserver.observe(entry));
                }
            });
        }

        function schedule() {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(refresh);
        }

        const observer = new MutationObserver(schedule);

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true
        });

        window.addEventListener("resize", schedule);
        refresh();

        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
            resizeObserver.disconnect();
            window.removeEventListener("resize", schedule);

            containers.forEach(container => {
                container.style.removeProperty("max-height");
            });
        };
    }, [selector, enabled]);
}
