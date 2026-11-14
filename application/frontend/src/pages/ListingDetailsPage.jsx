import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import "../stylesheet/ListingDetailsPage.css";

function ListingDetailsPage() {
  const { id } = useParams();
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadListing() {
      setLoading(true);
      setError("");
      setListing(null);
      try {
        const response = await fetch(`/api/listings/${encodeURIComponent(id)}`, {
          signal: controller.signal,
        });

        if (response.status === 404) {
          throw new Error("This listing could not be found.");
        }
        if (!response.ok) {
          throw new Error("Unable to load listing details.");
        }

        const data = await response.json();
        setListing(data);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadListing();
    return () => controller.abort();
  }, [id]);

  return (
    <main className="listing-details-page">
      <Link className="listing-back-link" to="/listings">← Back to search results</Link>
      {loading ? (
        <p role="status">Loading listing details...</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : listing ? (
        <article className="listing-details-card">
          <h1>{listing.title}</h1>
          <p className="listing-category">{listing.category}</p>
          <h2>About this tutoring listing</h2>
          <p className="listing-description">{listing.description}</p>
          <p className="listing-price">${listing.price}</p>
        </article>
      ) : null}
    </main>
  );
}

export default ListingDetailsPage;
