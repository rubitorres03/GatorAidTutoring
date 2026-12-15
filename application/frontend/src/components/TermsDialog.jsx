import { useEffect, useId, useRef } from "react";

// GatorAid platform terms of service
const SECTIONS = [
  {
    "heading": "01. About GatorAid",
    "text": "GatorAid is a student-developed software engineering project designed to connect the San Francisco State University community with peer tutoring opportunities. It supports academic collaboration and independent learning."
  },
  {
    "heading": "02. Eligibility and Accounts",
    "text": "Users must meet the platform's SFSU email eligibility requirements, provide accurate account information, and protect their login credentials. Users must not impersonate others or access another person's account without authorization."
  },
  {
    "heading": "03. Academic Integrity",
    "text": "Tutoring must support independent learning and comply with applicable SFSU academic integrity policies. Users must not use GatorAid to facilitate cheating, plagiarism, unauthorized collaboration, or the completion of graded work on another student's behalf."
  },
  {
    "heading": "04. Community Standards",
    "text": "Users are expected to communicate respectfully and maintain an inclusive learning environment. Harassment, discrimination, threats, spam, fraudulent activity, and inappropriate content are prohibited."
  },
  {
    "heading": "05. Tutoring Responsibilities",
    "text": "Students and tutors are responsible for communicating expectations, providing accurate availability, honoring scheduled appointments, and communicating cancellations. Tutors should accurately represent their academic knowledge and qualifications."
  },
  {
    "heading": "06. Privacy and Personal Information",
    "text": "Users should provide only information necessary to participate in academic tutoring. Do not share passwords, sensitive personal information, private communications, or another user's information without permission."
  },
  {
    "heading": "07. Platform Safety and Moderation",
    "text": "Users must not attempt to bypass security controls, disrupt the platform, or misuse its services. Accounts and content may be reviewed or removed in accordance with the platform's moderation procedures."
  },
  {
    "heading": "08. Platform Availability",
    "text": "GatorAid is an educational software project. Features may change or become temporarily unavailable. The platform does not guarantee tutor availability, academic performance, or specific learning outcomes."
  }
];

// Popup with the terms and conditions. open shows or hides it; onClose runs
// when the user closes it with the Close button, Escape or a backdrop click.
function TermsDialog({ open, onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="terms-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // The content fills the dialog, so a click on the dialog itself is on the backdrop
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="terms-dialog-content">
        <header className="terms-header">
          <span className="terms-eyebrow">GatorAid / Community Guidelines</span>
          <h2 id={titleId}>Terms of Service</h2>
          <p className="terms-intro">
            Please review these terms before using GatorAid.
          </p>
        </header>

        <div className="terms-dialog-text">
          {SECTIONS.map((section) => (
            <section key={section.heading}>
              <h3>{section.heading}</h3>
              <p>{section.text}</p>
            </section>
          ))}
        </div>

        <button type="button" className="terms-dialog-close" onClick={onClose} autoFocus>
          Close
        </button>
      </div>
    </dialog>
  );
}

export default TermsDialog;
