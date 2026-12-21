"use client";

import { useState } from "react";

const TIME_SLOTS = [
  "09:30 AM",
  "11:00 AM",
  "01:00 PM",
  "02:30 PM",
  "04:00 PM",
  "05:30 PM"
];

const MEETING_TYPES = [
  "In-Person Viewing",
  "Office Consultation",
  "Video Tour",
  "Phone Call",
  "Home Valuation Visit"
];

export default function AppointmentSection({ properties = [], onShowToast }) {
  const today = new Date().toISOString().split("T")[0];

  const [meetingType, setMeetingType] = useState("In-Person Viewing");
  const [appointmentDate, setAppointmentDate] = useState(today);
  const [appointmentTime, setAppointmentTime] = useState("11:00 AM");
  const [propertyTitle, setPropertyTitle] = useState("General Consultation");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!clientName.trim() || !clientPhone.trim() || !appointmentDate || !appointmentTime) {
      onShowToast("Please fill in your name, phone number, preferred date, and time slot.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientName: clientName.trim(),
          clientPhone: clientPhone.trim(),
          clientEmail: clientEmail.trim(),
          clientAddress: clientAddress.trim(),
          appointmentDate,
          appointmentTime,
          meetingType,
          propertyTitle,
          notes: notes.trim()
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onShowToast(data.error || "Could not book appointment. Please try again.");
        return;
      }

      setConfirmation({
        clientName: clientName.trim(),
        appointmentDate,
        appointmentTime,
        meetingType,
        propertyTitle
      });
      onShowToast(`Appointment booked for ${appointmentDate} at ${appointmentTime}!`);
    } catch {
      onShowToast("Network error while booking appointment. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="section appointment-section" id="appointment">
      <div className="container appointment-grid">
        <div className="appointment-intro">
          <p className="eyebrow">Private Scheduling</p>
          <h2 className="section-title">Book an Appointment with Minhaz</h2>
          <p className="appointment-lead">
            Reserve a dedicated time for a private property walkthrough, home valuation visit, or 1-on-1 advisory call—in person or online.
          </p>

          <div className="appointment-highlights">
            <div className="appointment-highlight-item">
              <span className="highlight-dot" aria-hidden="true"></span>
              <div>
                <strong>Flexible Daily Availability</strong>
                <p>Schedule between 9:30 AM and 5:30 PM, seven days a week.</p>
              </div>
            </div>
            <div className="appointment-highlight-item">
              <span className="highlight-dot" aria-hidden="true"></span>
              <div>
                <strong>Direct Confirmation</strong>
                <p>Minhaz personally reviews every booking and confirms via phone or WhatsApp.</p>
              </div>
            </div>
            <div className="appointment-highlight-item">
              <span className="highlight-dot" aria-hidden="true"></span>
              <div>
                <strong>In-Person or Live Video</strong>
                <p>Tour properties from anywhere or walk through neighborhoods together.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="appointment-card">
          {!confirmation ? (
            <form className="appointment-form" onSubmit={handleSubmit}>
              <h3>Choose Date, Time &amp; Details</h3>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="aptMeetingType">Meeting Type</label>
                  <select
                    id="aptMeetingType"
                    value={meetingType}
                    onChange={(e) => setMeetingType(e.target.value)}
                  >
                    {MEETING_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="aptDate">Preferred Date *</label>
                  <input
                    id="aptDate"
                    type="date"
                    min={today}
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <span className="slot-label">Preferred Time Slot *</span>
                <div className="time-slot-grid" role="group" aria-label="Choose a time slot">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      className={`time-slot-btn ${appointmentTime === slot ? "active" : ""}`}
                      onClick={() => setAppointmentTime(slot)}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="aptProperty">Property of Interest</label>
                <select
                  id="aptProperty"
                  value={propertyTitle}
                  onChange={(e) => setPropertyTitle(e.target.value)}
                >
                  <option value="General Consultation">General Consultation</option>
                  {properties.map((prop) => (
                    <option key={prop.id} value={`${prop.title} (${prop.priceDisplay})`}>
                      {prop.title} &mdash; {prop.priceDisplay}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="aptName">Full Name *</label>
                  <input
                    id="aptName"
                    type="text"
                    placeholder="Your full name"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="aptPhone">Phone / WhatsApp *</label>
                  <input
                    id="aptPhone"
                    type="tel"
                    placeholder="+1 (555) 000-0000"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="aptEmail">Email (optional)</label>
                  <input
                    id="aptEmail"
                    type="email"
                    placeholder="you@example.com"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="aptAddress">Your / Property Address</label>
                  <input
                    id="aptAddress"
                    type="text"
                    placeholder="Area or street address"
                    value={clientAddress}
                    onChange={(e) => setClientAddress(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="aptNotes">Notes for Minhaz</label>
                <textarea
                  id="aptNotes"
                  rows={2}
                  placeholder="Anything specific you would like to cover during the appointment..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                ></textarea>
              </div>

              <button type="submit" className="btn btn-gold btn-full" disabled={submitting}>
                {submitting ? "Booking Appointment..." : "Confirm Appointment Request"}
              </button>
            </form>
          ) : (
            <div className="form-success-card">
              <div className="success-badge" aria-hidden="true">
                &#10003;
              </div>
              <h3>Appointment Request Received</h3>
              <p>
                Thank you, <strong>{confirmation.clientName}</strong>. Your{" "}
                <strong>{confirmation.meetingType}</strong> for{" "}
                <strong>{confirmation.appointmentDate}</strong> at{" "}
                <strong>{confirmation.appointmentTime}</strong> ({confirmation.propertyTitle}) has been scheduled for Minhaz&rsquo;s confirmation.
              </p>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setConfirmation(null);
                  setClientName("");
                  setClientPhone("");
                  setClientEmail("");
                  setClientAddress("");
                  setNotes("");
                }}
              >
                Book Another Appointment
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
