"use client";

import { useState, useEffect } from "react";

export default function PropertyModal({
  property,
  onClose,
  onEstimateMortgage,
  onInquireLease,
  onShowToast
}) {
  const [visitorName, setVisitorName] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [visitorAddress, setVisitorAddress] = useState("");
  const [tourDate, setTourDate] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!property) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [property, onClose]);

  if (!property) return null;

  async function handleTourSubmit(e) {
    e.preventDefault();
    if (!visitorName.trim() || !visitorPhone.trim() || !tourDate) return;
    setSubmitting(true);
    try {
      await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inquiryType: "Private Viewing Request",
          name: visitorName.trim(),
          phone: visitorPhone.trim(),
          email: "tour-request@realtorminhaz.local",
          budget: `${property.title} (${property.priceDisplay})`,
          address: visitorAddress.trim() || property.location,
          propertyLocation: property.location,
          propertyTitle: property.title,
          preferredDate: tourDate,
          sourceUrl: typeof window !== "undefined" ? window.location.href : "",
          message: `Requested private viewing for ${property.title} on ${tourDate}.`
        })
      });
      onShowToast(`Tour request for ${property.title} (${tourDate}) sent to Minhaz!`);
      setVisitorName("");
      setVisitorPhone("");
      setVisitorAddress("");
      setTourDate("");
      onClose();
    } catch {
      onShowToast("Could not send tour request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog">
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Close property details"
        >
          &times;
        </button>

        <div className="modal-hero">
          <img src={property.image} alt={property.title} />
        </div>

        <div className="modal-grid">
          <div>
            <span className={`badge ${property.status === "rent" ? "badge-rent" : "badge-sale"}`}>
              {property.statusLabel}
            </span>
            <div className="modal-price">{property.priceDisplay}</div>
            <h2 className="modal-title" id="modalTitle">
              {property.title}
            </h2>
            <p className="card-location">{property.location}</p>

            <div className="modal-specs">
              {property.beds > 0 && <span>{property.beds} Bedrooms</span>}
              <span>{property.baths} Bathrooms</span>
              <span>{Number(property.sqft || 0).toLocaleString("en-US")} sq ft</span>
              <span>Built {property.yearBuilt}</span>
            </div>

            <p>{property.description}</p>

            {Array.isArray(property.amenities) && property.amenities.length > 0 && (
              <>
                <h4>Highlights &amp; Amenities</h4>
                <ul className="amenities-list">
                  {property.amenities.map((amenity, idx) => (
                    <li key={`${amenity}-${idx}`}>{amenity}</li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <aside className="modal-sidebar">
            <h4>Schedule a Viewing with Minhaz</h4>
            <form className="modal-tour-form" onSubmit={handleTourSubmit}>
              <input
                type="text"
                placeholder="Your full name"
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                required
              />
              <input
                type="tel"
                placeholder="Phone or WhatsApp"
                value={visitorPhone}
                onChange={(e) => setVisitorPhone(e.target.value)}
                required
              />
              <input
                type="text"
                placeholder="Your address or neighborhood (optional)"
                value={visitorAddress}
                onChange={(e) => setVisitorAddress(e.target.value)}
              />
              <input
                type="date"
                value={tourDate}
                onChange={(e) => setTourDate(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-gold btn-full" disabled={submitting}>
                {submitting ? "Sending Request..." : "Request Private Tour"}
              </button>
            </form>

            {property.status === "sale" ? (
              <button
                type="button"
                className="btn btn-outline btn-full"
                onClick={() => onEstimateMortgage(property)}
              >
                Estimate Mortgage for This Home
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-outline btn-full"
                onClick={() => onInquireLease(property)}
              >
                Ask About Lease Terms
              </button>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
