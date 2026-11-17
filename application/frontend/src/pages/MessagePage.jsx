import { Link, useParams } from "react-router-dom";
import "../stylesheet/MessagePage.css";

function MessagePage() {
    const { recipientId } = useParams();

    return (
        <main className="message-page">
            <section className="message-panel" aria-labelledby="message-page-title">
                <h1 id="message-page-title">Send a Message</h1>
                <p className="message-page-note">scaffolding, not finished</p>
                <p className="message-recipient">Sending message to... ID: {recipientId}</p>

                <form className="message-form" onSubmit={(event) => event.preventDefault()}>
                    <label className="message-label" htmlFor="message-body">Message</label>
                    <textarea
                        id="message-body"
                        name="message"
                        placeholder="Hmm..what to say..."
                        rows={6}
                    />

                    <div className="message-actions">
                        <button className="message-action message-action-primary" type="submit">Send</button>
                        <Link className="message-action message-action-secondary" to="/dashboard">Cancel</Link>
                    </div>
                </form>
            </section>
        </main>
    );
}

export default MessagePage;
