import { useEffect, useState } from "react";

// Department selections use names to match the search API.
export default function DepartmentFilter({ value, onChange }) {
    const [departments, setDepartments] = useState([]);
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        fetch("/api/departments", { signal: controller.signal })
            .then((response) => {
                if (!response.ok) {
                    throw new Error("Unable to load departments.");
                }
                return response.json();
            })
            .then((data) => {
                if (!controller.signal.aborted) {
                    setDepartments(data.departments || []);
                }
            })
            .catch((error) => {
                if (error.name !== "AbortError" && !controller.signal.aborted) {
                    setError(error.message);
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, []);

    const search = query.trim().toLowerCase();

    const matches = departments.filter((department) =>
        value.includes(department.department_name) ||
        department.department_name.toLowerCase().includes(search) ||
        department.department_abbreviation.toLowerCase().includes(search)
    );

    function toggleDepartment(name) {
        onChange((current) =>
            current.includes(name)
                ? current.filter((item) => item !== name)
                : [...current, name]
        );
    }

    return (
        <div className="department-checkbox-filter">
            <input
                type="search"
                aria-label="Search departments"
                placeholder="Search departments"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
            />

            <div
                className="department-checkbox-options"
                role="group"
                aria-label="Departments"
            >
                {loading && <p role="status">Loading departments...</p>}
                {error && <p role="alert">{error}</p>}

                {!loading && !error && matches.length === 0 && (
                    <p>No matching departments.</p>
                )}

                {matches.map((department) => (
                    <label key={department.department_id}>
                        <input
                            type="checkbox"
                            checked={value.includes(department.department_name)}
                            onChange={() => toggleDepartment(department.department_name)}
                        />
                        <span>
                            {department.department_abbreviation}
                            {" - "}
                            {department.department_name}
                        </span>
                    </label>
                ))}
            </div>
        </div>
    );
}
