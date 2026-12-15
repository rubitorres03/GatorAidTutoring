import { useEffect, useId, useState } from "react";
import "../stylesheet/MajorSelector.css";
import "../stylesheet/SubjectFilter.css";

// Searchable picker for course subjects (e.g. CSC, MATH). Several subjects can
// be picked; each shows as a removable chip. `value` holds subject names, which
// is what the search API's department filter matches.
export default function SubjectFilter({ value, onChange }) {
    const inputId = useId();
    const listId = `${inputId}-suggestions`;

    const [subjects, setSubjects] = useState([]);
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);

    useEffect(() => {
        const controller = new AbortController();

        fetch("/api/departments", { signal: controller.signal })
            .then((response) => (response.ok ? response.json() : { departments: [] }))
            .then((data) => setSubjects(data.departments || []))
            .catch((error) => {
                if (error.name !== "AbortError") setSubjects([]);
            });

        return () => controller.abort();
    }, []);

    const search = query.trim().toLowerCase();
    const available = subjects.filter((subject) => !value.includes(subject.department_name));

    // Code or name starting with the text comes first, then any other match
    const startsWith = (subject) =>
        subject.department_abbreviation.toLowerCase().startsWith(search) ||
        subject.department_name.toLowerCase().startsWith(search);
    const contains = (subject) =>
        subject.department_abbreviation.toLowerCase().includes(search) ||
        subject.department_name.toLowerCase().includes(search);

    const matches = [
        ...available.filter(startsWith),
        ...available.filter((subject) => !startsWith(subject) && contains(subject)),
    ];

    function addSubject(subject) {
        onChange([...value, subject.department_name]);
        setQuery("");
        setActive(-1);
    }

    function removeSubject(name) {
        onChange(value.filter((item) => item !== name));
    }

    function handleKeyDown(event) {
        if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
            setActive((previous) => Math.min(previous + 1, matches.length - 1));
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive((previous) => Math.max(previous - 1, 0));
        } else if (event.key === "Enter" && open) {
            event.preventDefault();
            const pick = active >= 0 ? matches[active] : matches.length === 1 ? matches[0] : null;
            if (pick) addSubject(pick);
        } else if (event.key === "Escape") {
            setOpen(false);
            setActive(-1);
        } else if (event.key === "Backspace" && !query && value.length) {
            removeSubject(value[value.length - 1]);
        }
    }

    return (
        <div className="subject-filter">
            <div className="major-selector">
                <input
                    id={inputId}
                    type="text"
                    role="combobox"
                    aria-label="Search subjects"
                    aria-autocomplete="list"
                    aria-expanded={open}
                    aria-controls={listId}
                    aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="Search subjects"
                    value={query}
                    onChange={(event) => {
                        setQuery(event.target.value);
                        setOpen(true);
                        setActive(-1);
                    }}
                    onFocus={() => setOpen(true)}
                    onBlur={() => {
                        setOpen(false);
                        setActive(-1);
                        setQuery("");
                    }}
                    onKeyDown={handleKeyDown}
                />

                <svg className="subject-chevron" aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
                    <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>

                {open && (
                    <ul id={listId} className="major-options" role="listbox">
                        {matches.length ? matches.map((subject, index) => (
                            <li
                                id={`${listId}-${index}`}
                                key={subject.department_id}
                                role="option"
                                aria-selected={false}
                                className={active === index ? "active" : ""}
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => addSubject(subject)}
                                onMouseEnter={() => setActive(index)}
                            >
                                <strong>{subject.department_abbreviation}</strong> {subject.department_name}
                            </li>
                        )) : (
                            <li className="major-empty">No matching subjects.</li>
                        )}
                    </ul>
                )}
            </div>

            {value.length > 0 && (
                <ul className="subject-chips" aria-label="Selected subjects">
                    {value.map((name) => (
                        <li key={name}>
                            {name}
                            <button type="button" aria-label={`Remove ${name}`} onClick={() => removeSubject(name)}>
                                &times;
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
