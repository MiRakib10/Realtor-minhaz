"use client";

import { useState, useEffect } from "react";

// Update these links with Minhaz's exact social profiles & phone number
export const SOCIAL_CHANNELS = [
  {
    id: "whatsapp",
    label: "WhatsApp",
    handle: "+1 (555) 234-5678",
    href: "https://wa.me/15552345678?text=Hi%20Minhaz%2C%20I%27m%20interested%20in%20a%20property%20on%20RealtorMinhaz"
  },
  {
    id: "gmail",
    label: "Gmail",
    handle: "minhaz.realtor@gmail.com",
    href: "https://mail.google.com/mail/?view=cm&to=minhaz.realtor@gmail.com&su=Real%20Estate%20Inquiry"
  },
  {
    id: "facebook",
    label: "Facebook",
    handle: "fb.com/realtorminhaz",
    href: "https://www.facebook.com/profile.php?id=61581571862483"
  },
  {
    id: "instagram",
    label: "Instagram",
    handle: "@realtorminhaz",
    href: "https://instagram.com/realtorminhaz"
  }
];

export function SocialIcon({ id }) {
  if (id === "whatsapp") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 3.2C7.14 3.2 3.2 7.1 3.2 11.92C3.2 13.56 3.66 15.1 4.46 16.41L3.3 20.8L7.86 19.62C9.12 20.31 10.52 20.66 12 20.66C16.86 20.66 20.8 16.75 20.8 11.93C20.8 7.1 16.86 3.2 12 3.2Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M9.1 8.9C8.92 8.5 8.73 8.48 8.52 8.48H8.06C7.88 8.48 7.6 8.55 7.36 8.81C7.12 9.07 6.45 9.7 6.45 10.97C6.45 12.24 7.38 13.46 7.51 13.63C7.64 13.8 9.31 16.46 11.94 17.49C14.12 18.35 14.57 18.18 15.05 18.14C15.53 18.1 16.59 17.51 16.81 16.9C17.03 16.29 17.03 15.77 16.96 15.66C16.89 15.55 16.72 15.49 16.45 15.36C16.19 15.23 14.9 14.6 14.66 14.51C14.42 14.42 14.24 14.38 14.07 14.64C13.9 14.9 13.39 15.49 13.24 15.66C13.09 15.83 12.93 15.85 12.67 15.72C12.41 15.59 11.57 15.31 10.57 14.42C9.79 13.72 9.27 12.86 9.12 12.6C8.97 12.34 9.1 12.2 9.23 12.07C9.35 11.95 9.49 11.77 9.62 11.62C9.75 11.47 9.79 11.36 9.88 11.19C9.97 11.02 9.92 10.87 9.86 10.74C9.79 10.61 9.28 9.31 9.1 8.9Z"
          fill="currentColor"
        />
      </svg>
    );
  }
  if (id === "gmail") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M3.5 7.5C3.5 6.4 4.4 5.5 5.5 5.5H18.5C19.6 5.5 20.5 6.4 20.5 7.5V16.5C20.5 17.6 19.6 18.5 18.5 18.5H5.5C4.4 18.5 3.5 17.6 3.5 16.5V7.5Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M4 6.8L12 13L20 6.8"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (id === "facebook") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M14.5 20.5V13.2H17L17.4 10.2H14.5V8.3C14.5 7.45 14.74 6.85 15.96 6.85H17.5V4.16C17.23 4.12 16.32 4.05 15.27 4.05C13.06 4.05 11.55 5.4 11.55 7.88V10.2H9V13.2H11.55V20.5H14.5Z"
          fill="currentColor"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="4.5" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="12" cy="12" r="3.6" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="16.8" cy="7.2" r="1.1" fill="currentColor" />
    </svg>
  );
}

export default function ContactSection({ prefill, onShowToast }) {
  const [inquiryType, setInquiryType] = useState("Buy a Property");
  const [budget, setBudget] = useState("");
  const [address, setAddress] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState("");

  useEffect(() => {
    if (!prefill) return;
    if (prefill.inquiryType) setInquiryType(prefill.inquiryType);
    if (prefill.budget !== undefined) setBudget(prefill.budget);
    if (prefill.address !== undefined) setAddress(prefill.address);
    if (prefill.message !== undefined) setMessage(prefill.message);
    setSubmittedMsg("");
  }, [prefill]);

  async function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = true;
    if (!phone.trim()) nextErrors.phone = true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = true;

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      onShowToast("Please complete your name, phone number, and a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inquiryType,
          budget: budget.trim(),
          address: address.trim(),
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          message: message.trim(),
          sourceUrl: typeof window !== "undefined" ? window.location.href : ""
        })
      });

      if (!res.ok) {
        throw new Error("Request failed");
      }

      setSubmittedMsg(
        `Thank you, ${name.trim()}. Your ${inquiryType.toLowerCase()} request has been saved—Minhaz will reach out at ${phone.trim()} or ${email.trim()}.`
      );
      onShowToast("Inquiry sent to RealtorMinhaz.");
    } catch {
      onShowToast("Unable to submit inquiry right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="section contact-section" id="contact">
      <div className="container contact-grid">
        <div className="contact-info">
          <p className="eyebrow">Direct Connection</p>
          <h2 className="section-title">Speak Directly with Minhaz</h2>
          <p className="contact-lead">
            Have a question about a listing, want a complimentary valuation for your home, or need help narrowing down neighborhoods? Reach out directly.
          </p>

          <div className="contact-cards">
            <div className="contact-detail-item">
              <span className="contact-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M4 6H20V18H4V6Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                  <path d="M4 7L12 13L20 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                <span className="detail-label">Gmail</span>
                <a href="mailto:minhaz.realtor@gmail.com" className="detail-value">
                  minhaz.realtor@gmail.com
                </a>
              </div>
            </div>

            <div className="contact-detail-item">
              <span className="contact-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M6.5 4.5H10L11.5 8.5L9.5 10C10.6 12.2 12.3 13.9 14.5 15L16 13L20 14.5V18C20 19.1 19.1 20 18 20C10.8 19.5 4.5 13.2 4 6C4 4.9 4.9 4.5 6.5 4.5Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <div>
                <span className="detail-label">Direct Phone / WhatsApp</span>
                <a href="tel:+15552345678" className="detail-value">
                  +1 (555) 234-5678
                </a>
              </div>
            </div>

            <div className="contact-detail-item">
              <span className="contact-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M12 7.5V12.5L15.5 14.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </span>
              <div>
                <span className="detail-label">Viewing &amp; Advisory Hours</span>
                <span className="detail-value">Daily &bull; 9:00 AM &ndash; 7:00 PM</span>
              </div>
            </div>
          </div>

          <div className="social-connect-block">
            <span className="social-connect-label">Connect Directly on Social &amp; Messaging</span>
            <div className="social-contact-grid">
              {SOCIAL_CHANNELS.map((channel) => (
                <a
                  key={channel.id}
                  href={channel.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`social-contact-card social-${channel.id}`}
                >
                  <span className="social-contact-icon">
                    <SocialIcon id={channel.id} />
                  </span>
                  <span className="social-contact-meta">
                    <strong>{channel.label}</strong>
                    <span>{channel.handle}</span>
                  </span>
                </a>
              ))}
            </div>
          </div>

          <div className="contact-note-box">
            <strong>New Launch Promise:</strong> All inquiries go directly to Minhaz for prompt 1-on-1 follow-up.
          </div>
        </div>

        <div className="contact-form-wrap">
          {!submittedMsg ? (
            <form className="contact-form" onSubmit={handleSubmit} noValidate>
              <h3>Request Consultation or Valuation</h3>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="inquiryType">I would like to</label>
                  <select
                    id="inquiryType"
                    value={inquiryType}
                    onChange={(e) => setInquiryType(e.target.value)}
                  >
                    <option value="Buy a Property">Buy a Property</option>
                    <option value="Sell / Free Valuation">Sell / Request Free Valuation</option>
                    <option value="Rent / Lease Inquiry">Rent or Lease a Property</option>
                    <option value="Investment / Commercial">Investment / Commercial Advisory</option>
                    <option value="General Question">General Question</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="contactBudget">Target Budget / Property</label>
                  <input
                    type="text"
                    id="contactBudget"
                    placeholder="e.g. $500k–$750k or Villa tour"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="contactName">
                    Full Name <span aria-hidden="true">*</span>
                  </label>
                  <input
                    type="text"
                    id="contactName"
                    className={errors.name ? "input-error" : ""}
                    placeholder="Your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="contactPhone">
                    Phone Number <span aria-hidden="true">*</span>
                  </label>
                  <input
                    type="tel"
                    id="contactPhone"
                    className={errors.phone ? "input-error" : ""}
                    placeholder="+1 (555) 000-0000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="contactEmail">
                    Email Address <span aria-hidden="true">*</span>
                  </label>
                  <input
                    type="email"
                    id="contactEmail"
                    className={errors.email ? "input-error" : ""}
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="contactAddress">Property / Your Address</label>
                  <input
                    type="text"
                    id="contactAddress"
                    placeholder="e.g. 42 Crestview Ave, North District"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="contactMessage">Tell Minhaz about your plans</label>
                <textarea
                  id="contactMessage"
                  rows={4}
                  placeholder="Preferred neighborhoods, timeline, number of bedrooms, or property address for valuation..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                ></textarea>
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
                {submitting ? "Sending Inquiry..." : "Send Inquiry to Minhaz"}
              </button>
            </form>
          ) : (
            <div className="form-success-card">
              <div className="success-badge" aria-hidden="true">
                &#10003;
              </div>
              <h3>Thank you! Your message is with Minhaz.</h3>
              <p>{submittedMsg}</p>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setSubmittedMsg("");
                  setName("");
                  setPhone("");
                  setEmail("");
                  setBudget("");
                  setAddress("");
                  setMessage("");
                }}
              >
                Send Another Inquiry
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
