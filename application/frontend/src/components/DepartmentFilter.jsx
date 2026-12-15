import { useEffect, useId, useState } from "react";
import "../stylesheet/MajorSelector.css";
import "../stylesheet/DepartmentFilter.css";

// Searchable picker for departments (e.g. CSC, MATH). Several departments can
// be picked; each shows as a removable chip. `value` holds department names,
// which is what the search API's department filter matches.
export default function DepartmentFilter({ value, onChange }) {
    const inputId = useId();
    const listId = `${inputId}-suggestions`;

    const [departments, setDepartments] = useState([]);
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);

    useEffect(() => {
        const controller = new AbortController();

        fetch("/api/departments", { signal: controller.signal })
            .then((response) => (response.ok ? response.json() : { departments: [] }))
            .then((data) => setDepartments(data.departments || []))
            .catch((error) => {
                if (error.name !== "AbortError") setDepartments([]);
            });

        return () => controller.abort();
    }, []);

    const search = query.trim().toLowerCase();
    const available = departments.filter((department) => !value.includes(department.department_name));

    // Code or name starting with the text comes first, then any other match
    const startsWith = (department) =>
        department.department_abbreviation.toLowerCase().startsWith(search) ||
        department.department_name.toLowerCase().startsWith(search);
    const contains = (department) =>
        department.department_abbreviation.toLowerCase().includes(search) ||
        department.department_name.toLowerCase().includes(search);

    const matches = [
        ...available.filter(startsWith),
        ...available.filter((department) => !startsWith(department) && contains(department)),
    ];

    function addDepartment(department) {
        onChange([...value, department.department_name]);
        setQuery("");
        setActive(-1);
    }

    function removeDepartment(name) {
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
            if (pick) addDepartment(pick);
        } else if (event.key === "Escape") {
            setOpen(false);
            setActive(-1);
        } else if (event.key === "Backspace" && !query && value.length) {
            removeDepartment(value[value.length - 1]);
        }
    }

    return (
        <div className="department-filter">
            <div className="major-selector">
                <input
                    id={inputId}
                    type="text"
                    role="combobox"
                    aria-label="Search departments"
                    aria-autocomplete="list"
                    aria-expanded={open}
                    aria-controls={listId}
                    aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="Search"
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

                <svg className="department-chevron" aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
                    <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>

                {open && (
                    <ul id={listId} className="major-options" role="listbox">
                        {matches.length ? matches.map((department, index) => (
                            <li
                                id={`${listId}-${index}`}
                                key={department.department_id}
                                role="option"
                                aria-selected={false}
                                className={active === index ? "active" : ""}
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => addDepartment(department)}
                                onMouseEnter={() => setActive(index)}
                            >
                                <strong>{department.department_abbreviation}</strong> {department.department_name}
                            </li>
                        )) : (
                            <li className="major-empty">No matching departments.</li>
                        )}
                    </ul>
                )}
            </div>

            {value.length > 0 && (
                <ul className="department-chips" aria-label="Selected departments">
                    {value.map((name) => (
                        <li key={name}>
                            {name}
                            <button type="button" aria-label={`Remove ${name}`} onClick={() => removeDepartment(name)}>
                                &times;
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
