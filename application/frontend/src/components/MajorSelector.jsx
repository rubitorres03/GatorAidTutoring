import { useEffect, useId, useState } from "react";
import { MAJORS } from "../data/majors";
import "../stylesheet/MajorSelector.css";

function distance(a, b) {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);

    for (let i = 1; i <= a.length; i++) {
        const next = [i];

        for (let j = 1; j <= b.length; j++) {
            next[j] = Math.min(
                next[j - 1] + 1,
                row[j] + 1,
                row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
            );
        }

        row = next;
    }

    return row[b.length];
}

export default function MajorSelector({
    id,
    name = "major",
    value = "",
    onChange,
    required = false,
}) {
    const generatedId = useId();
    const inputId = id || generatedId;
    const listId = `${inputId}-suggestions`;

    const [query, setQuery] = useState(value);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);

    useEffect(() => {
        if (value) setQuery(value);
    }, [value]);

    const search = query.trim().toLowerCase();

    const prefixMatches = MAJORS.filter(
        major => major.toLowerCase().startsWith(search)
    );

    const otherMatches = MAJORS.filter(
        major =>
            !major.toLowerCase().startsWith(search) &&
            major.toLowerCase().includes(search)
    );

    let matches = [...prefixMatches, ...otherMatches];

    if (!matches.length && search.length >= 3) {
        matches = MAJORS.map(major => {
            const lower = major.toLowerCase();
            const score = Math.min(
                distance(search, lower),
                distance(search, lower.slice(0, search.length)),
                ...lower.split(" ").map(word => distance(search, word))
            );

            return { major, score };
        })
            .filter(item => item.score <= (search.length > 6 ? 3 : 2))
            .sort((a, b) => a.score - b.score)
            .slice(0, 6)
            .map(item => item.major);
    }

    function selectMajor(major) {
        setQuery(major);
        onChange({ target: { name, value: major, type: "text" } });
        setOpen(false);
        setActive(-1);
    }

    function handleInput(event) {
        const text = event.target.value;

        setQuery(text);
        setOpen(true);
        setActive(-1);

        onChange({
            target: { name, value: "", type: "text" }
        });
    }

    function handleBlur(event) {
        setOpen(false);
        setActive(-1);

        const exact = MAJORS.find(
            major => major.toLowerCase() === search
        );

        if (exact) {
            selectMajor(exact);
        } else if (!value) {
            setQuery("");
        } else {
            setQuery(value);
        }
    }

    function handleKeyDown(event) {
        if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);

            setActive(previous =>
                Math.min(previous + 1, matches.length - 1)
            );
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive(previous => Math.max(previous - 1, 0));
        } else if (event.key === "Enter" && open) {
            event.preventDefault();

            if (active >= 0 && matches[active]) {
                selectMajor(matches[active]);
            } else {
                const exact = matches.find(
                    major => major.toLowerCase() === search
                );

                if (exact) selectMajor(exact);
            }
        } else if (event.key === "Escape") {
            setOpen(false);
            setActive(-1);
        }
    }

    return (
        <div className="major-selector">
            <input
                id={inputId}
                name={name}
                type="text"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={open}
                aria-controls={listId}
                aria-activedescendant={
                    open && active >= 0
                        ? `${listId}-${active}`
                        : undefined
                }
                autoComplete="off"
                autoCapitalize="words"
                spellCheck={false}
                placeholder="Start typing your major"
                value={query}
                required={required}
                onChange={handleInput}
                onFocus={() => setOpen(true)}
                onBlur={handleBlur}
                onKeyDown={handleKeyDown}
            />

            <span className="major-chevron" aria-hidden="true">
                &#8964;
            </span>

            {open && (
                <ul id={listId} className="major-options" role="listbox">
                    {matches.length ? matches.map((major, index) => (
                        <li
                            id={`${listId}-${index}`}
                            key={major}
                            role="option"
                            aria-selected={major === value}
                            className={active === index ? "active" : ""}
                            onMouseDown={event => event.preventDefault()}
                            onClick={() => selectMajor(major)}
                            onMouseEnter={() => setActive(index)}
                        >
                            {major.toLowerCase().startsWith(search) ? (
                                <>
                                    <strong>{major.slice(0, search.length)}</strong>
                                    {major.slice(search.length)}
                                </>
                            ) : major}
                        </li>
                    )) : (
                        <li className="major-empty">
                            No matching majors. Try another spelling.
                        </li>
                    )}
                </ul>
            )}
        </div>
    );
}
