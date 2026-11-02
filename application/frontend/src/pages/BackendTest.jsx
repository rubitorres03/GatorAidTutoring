import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

function BackendTest() {
    const [message, setMessage] = useState("Connecting...");

    useEffect(() => {
        fetch("/api/test")
            .then(response => response.json())
            .then(data => setMessage(data.message))
            .catch(error => {
                console.error(error);
                setMessage("Could not connect to backend");
            });
    }, []);

    return (
        <div>
            <h1>Backend Test</h1>
            <p>{message}</p>

            <Link to="/team">
            <button>Back to Team Page</button>
            </Link>
        </div>
        
    );
}

export default BackendTest;