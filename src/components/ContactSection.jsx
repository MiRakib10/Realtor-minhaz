"use client";

import { useState, useEffect } from "react";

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
                <span className="detail-label">Email</span>
                <a href="mailto:hello@realtorminhaz.com" className="detail-value">
                  hello@realtorminhaz.com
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

          <div className="contact-note-box">
            <strong>New Launch Promise:</strong> All inquiries are stored directly in Minhaz&rsquo;s admin inbox for prompt 1-on-1 follow-up.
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
