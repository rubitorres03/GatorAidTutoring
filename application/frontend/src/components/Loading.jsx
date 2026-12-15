import "../stylesheet/Loading.css";

function Loading({ small = false }) {
    let className = "gator-loading";

    if (small) {
        className += " gator-loading--small";
    }

    return (
        <div className={className} role="status">
            <span className="gator-loading-spinner" aria-hidden="true" />
            <span>Loading...</span>
        </div>
    );
}

export default Loading;
