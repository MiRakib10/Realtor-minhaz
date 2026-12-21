"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ThemeToggle from "./ThemeToggle";

const PRESET_IMAGES = [
  { label: "Luxury Villa", url: "/images/prop-villa.png" },
  { label: "Sky Penthouse", url: "/images/prop-penthouse.png" },
  { label: "Modern Townhouse", url: "/images/prop-townhouse.png" },
  { label: "Designer Apartment", url: "/images/prop-apartment.png" },
  { label: "Commercial Pavilion", url: "/images/prop-commercial.png" },
  { label: "Lakeside Retreat", url: "/images/prop-retreat.png" }
];

const EMPTY_FORM = {
  title: "",
  status: "sale",
  type: "House",
  price: "",
  priceDisplay: "",
  location: "",
  beds: "3",
  baths: "2",
  sqft: "2000",
  yearBuilt: String(new Date().getFullYear()),
  badge: "New Listing",
  featured: true,
  image: "/images/prop-villa.png",
  summary: "",
  description: "",
  amenities: "Natural Sunlight, Modern Kitchen, Private Parking"
};

export default function AdminDashboard({
  initialProperties,
  initialInquiries,
  initialAppointments,
  username
}) {
  const router = useRouter();
  const [properties, setProperties] = useState(initialProperties || []);
  const [inquiries, setInquiries] = useState(initialInquiries || []);
  const [appointments, setAppointments] = useState(initialAppointments || []);
  const [activeTab, setActiveTab] = useState("properties");

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [inquirySearch, setInquirySearch] = useState("");
  const [appointmentSearch, setAppointmentSearch] = useState("");
  const [appointmentStatusFilter, setAppointmentStatusFilter] = useState("All");
  const [refreshingInquiries, setRefreshingInquiries] = useState(false);
  const [refreshingAppointments, setRefreshingAppointments] = useState(false);
  const [toast, setToast] = useState("");
  const [formError, setFormError] = useState("");

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }

  const stats = useMemo(() => {
    const forSale = properties.filter((p) => p.status === "sale").length;
    const forRent = properties.filter((p) => p.status === "rent").length;
    const featured = properties.filter((p) => p.featured).length;
    const pendingAppointments = appointments.filter((a) => a.status === "Pending").length;
    return {
      total: properties.length,
      forSale,
      forRent,
      featured,
      inquiries: inquiries.length,
      appointments: appointments.length,
      pendingAppointments
    };
  }, [properties, inquiries, appointments]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return properties;
    return properties.filter((item) =>
      `${item.title} ${item.location} ${item.type} ${item.statusLabel}`
        .toLowerCase()
        .includes(q)
    );
  }, [properties, searchQuery]);

  const filteredInquiries = useMemo(() => {
    const q = inquirySearch.trim().toLowerCase();
    if (!q) return inquiries;
    return inquiries.filter((item) =>
      `${item.name} ${item.phone} ${item.email} ${item.address || ""} ${item.propertyLocation || ""} ${item.ipAddress || ""} ${item.ipLocation?.summary || ""} ${item.ipLocation?.city || ""} ${item.ipLocation?.country || ""} ${item.ipLocation?.isp || ""} ${item.device || ""} ${item.budget || ""} ${item.inquiryType}`
        .toLowerCase()
        .includes(q)
    );
  }, [inquiries, inquirySearch]);

  const filteredAppointments = useMemo(() => {
    const q = appointmentSearch.trim().toLowerCase();
    return appointments.filter((item) => {
      if (appointmentStatusFilter !== "All" && item.status !== appointmentStatusFilter) {
        return false;
      }
      if (!q) return true;
      return `${item.clientName} ${item.clientPhone} ${item.clientEmail} ${item.clientAddress} ${item.propertyTitle} ${item.meetingType} ${item.appointmentDate} ${item.appointmentTime} ${item.ipAddress || ""} ${item.ipLocation?.summary || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [appointments, appointmentSearch, appointmentStatusFilter]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setFormError("");
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Image upload failed.");
        return;
      }

      setForm((prev) => ({ ...prev, image: data.url }));
      notify("Photo uploaded and ready to publish.");
    } catch {
      setFormError("Upload error. Please check the file and try again.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function startEdit(prop) {
    setEditingId(prop.id);
    setFormError("");
    setForm({
      title: prop.title || "",
      status: prop.status || "sale",
      type: prop.type || "House",
      price: String(prop.price || ""),
      priceDisplay: prop.priceDisplay || "",
      location: prop.location || "",
      beds: String(prop.beds ?? 0),
      baths: String(prop.baths ?? 0),
      sqft: String(prop.sqft ?? 0),
      yearBuilt: String(prop.yearBuilt || new Date().getFullYear()),
      badge: prop.badge || "",
      featured: Boolean(prop.featured),
      image: prop.image || "/images/prop-villa.png",
      summary: prop.summary || "",
      description: prop.description || "",
      amenities: Array.isArray(prop.amenities) ? prop.amenities.join(", ") : ""
    });
    document.getElementById("propertyEditorCard")?.scrollIntoView({ behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError("");
  }

  async function handleSaveProperty(e) {
    e.preventDefault();
    setFormError("");

    const numericPrice = Number(form.price);
    if (!form.title.trim() || !form.location.trim() || !form.description.trim() || !numericPrice || numericPrice <= 0) {
      setFormError("Please fill in property title, location, a positive price, and description.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        price: numericPrice,
        beds: Number(form.beds) || 0,
        baths: Number(form.baths) || 0,
        sqft: Number(form.sqft) || 0,
        yearBuilt: Number(form.yearBuilt) || new Date().getFullYear()
      };

      const endpoint = editingId ? `/api/properties/${editingId}` : "/api/properties";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        setFormError(data.error || "Could not save property.");
        return;
      }

      if (editingId) {
        setProperties((prev) =>
          prev.map((item) => (item.id === editingId ? data.property : item))
        );
        notify(`Updated "${data.property.title}". Live on home page!`);
      } else {
        setProperties((prev) => [data.property, ...prev]);
        notify(`Published "${data.property.title}" to the home page!`);
      }

      setEditingId(null);
      setForm(EMPTY_FORM);
      router.refresh();
    } catch {
      setFormError("Network error while saving property.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteProperty(prop) {
    if (!window.confirm(`Delete "${prop.title}"? It will be removed from the live homepage.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/properties/${prop.id}`, { method: "DELETE" });
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        notify("Could not delete property.");
        return;
      }
      setProperties((prev) => prev.filter((item) => item.id !== prop.id));
      if (editingId === prop.id) cancelEdit();
      notify(`Deleted "${prop.title}".`);
      router.refresh();
    } catch {
      notify("Error deleting property.");
    }
  }

  async function handleRefreshInquiries() {
    setRefreshingInquiries(true);
    try {
      const res = await fetch("/api/inquiries", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.inquiries)) {
          setInquiries(data.inquiries);
          notify("Inquiries list refreshed.");
        }
      }
    } catch {
      notify("Could not refresh inquiries.");
    } finally {
      setRefreshingInquiries(false);
    }
  }

  async function handleInquiryStatusChange(id, nextStatus) {
    try {
      const res = await fetch("/api/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: nextStatus })
      });
      if (res.ok) {
        const data = await res.json();
        setInquiries((prev) =>
          prev.map((item) => (item.id === id ? data.inquiry : item))
        );
        notify(`Marked inquiry as ${nextStatus}.`);
      } else {
        notify("Could not update inquiry status.");
      }
    } catch {
      notify("Error updating inquiry status.");
    }
  }

  async function handleRefreshAppointments() {
    setRefreshingAppointments(true);
    try {
      const res = await fetch("/api/appointments", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.appointments)) {
          setAppointments(data.appointments);
          notify("Appointments refreshed.");
        }
      }
    } catch {
      notify("Could not refresh appointments.");
    } finally {
      setRefreshingAppointments(false);
    }
  }

  async function handleAppointmentStatusChange(id, nextStatus) {
    try {
      const res = await fetch("/api/appointments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: nextStatus })
      });
      if (res.ok) {
        const data = await res.json();
        setAppointments((prev) =>
          prev.map((item) => (item.id === id ? data.appointment : item))
        );
        notify(`Appointment marked as ${nextStatus}.`);
      } else {
        notify("Could not update appointment status.");
      }
    } catch {
      notify("Error updating appointment status.");
    }
  }

  async function handleDeleteAppointment(id) {
    if (!window.confirm("Remove this appointment from the schedule?")) return;
    try {
      const res = await fetch(`/api/appointments?id=${encodeURIComponent(id)}`, {
        method: "DELETE"
      });
      if (res.ok) {
        setAppointments((prev) => prev.filter((item) => item.id !== id));
        notify("Appointment removed.");
      }
    } catch {
      notify("Could not remove appointment.");
    }
  }

  async function handleDeleteInquiry(id) {
    try {
      const res = await fetch(`/api/inquiries?id=${encodeURIComponent(id)}`, {
        method: "DELETE"
      });
      if (res.ok) {
        setInquiries((prev) => prev.filter((item) => item.id !== id));
        notify("Inquiry removed.");
      }
    } catch {
      notify("Could not remove inquiry.");
    }
  }

  return (
    <div className="admin-shell">
      {/* Top Admin Navigation */}
      <header className="admin-topbar">
        <div className="container admin-topbar-inner">
          <div className="admin-topbar-left">
            <Link href="/" className="brand brand-light">
              <span className="brand-mark" aria-hidden="true">
                <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M5 17.5L18 6.5L31 17.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M9.5 14.5V29.5H26.5V14.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M14.5 29.5V20.5H21.5V29.5" stroke="#C49A5B" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <span className="brand-text">
                <span className="brand-name">
                  Realtor<strong>Minhaz</strong>
                </span>
                <span className="brand-tag">Admin Studio</span>
              </span>
            </Link>
          </div>

          <div className="admin-topbar-actions">
            <ThemeToggle />
            <span className="admin-user-pill">Signed in as {username}</span>
            <Link href="/" className="btn btn-gold btn-sm">
              View Live Website
            </Link>
            <button type="button" className="btn btn-outline-light btn-sm" onClick={handleLogout}>
              Log Out
            </button>
          </div>
        </div>
      </header>

      <main className="container admin-main">
        {/* KPI Row */}
        <section className="admin-stats-grid" aria-label="Portfolio overview">
          <div className="admin-stat-card">
            <span className="stat-label">Total Listings</span>
            <strong className="stat-value">{stats.total}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="stat-label">For Sale</span>
            <strong className="stat-value">{stats.forSale}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="stat-label">For Rent</span>
            <strong className="stat-value">{stats.forRent}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="stat-label">Featured</span>
            <strong className="stat-value">{stats.featured}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="stat-label">Client Inquiries</span>
            <strong className="stat-value">{stats.inquiries}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="stat-label">Appointments</span>
            <strong className="stat-value">{stats.appointments}</strong>
          </div>
        </section>

        {/* Tabs */}
        <div className="admin-tabs">
          <button
            type="button"
            className={`admin-tab ${activeTab === "properties" ? "active" : ""}`}
            onClick={() => setActiveTab("properties")}
          >
            Manage Properties ({properties.length})
          </button>
          <button
            type="button"
            className={`admin-tab ${activeTab === "appointments" ? "active" : ""}`}
            onClick={() => setActiveTab("appointments")}
          >
            Appointments ({appointments.length})
            {stats.pendingAppointments > 0 && (
              <span className="tab-pending-dot">{stats.pendingAppointments} new</span>
            )}
          </button>
          <button
            type="button"
            className={`admin-tab ${activeTab === "inquiries" ? "active" : ""}`}
            onClick={() => setActiveTab("inquiries")}
          >
            Client Inquiries ({inquiries.length})
          </button>
        </div>

        {activeTab === "appointments" ? (
          <section className="admin-card">
            <div className="admin-card-head">
              <div>
                <p className="eyebrow">Scheduled Clients</p>
                <h2>Booked Appointments</h2>
              </div>
              <div className="admin-inquiry-controls">
                <select
                  aria-label="Filter appointments by status"
                  className="admin-status-select"
                  value={appointmentStatusFilter}
                  onChange={(e) => setAppointmentStatusFilter(e.target.value)}
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
                <input
                  type="search"
                  className="admin-search-input"
                  placeholder="Search client, date, phone, or property..."
                  value={appointmentSearch}
                  onChange={(e) => setAppointmentSearch(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleRefreshAppointments}
                  disabled={refreshingAppointments}
                >
                  {refreshingAppointments ? "Refreshing..." : "Refresh"}
                </button>
              </div>
            </div>

            {filteredAppointments.length === 0 ? (
              <p className="admin-empty-text">
                {appointments.length === 0
                  ? "No appointments booked yet. Clients who book from the homepage Appointment section will appear here."
                  : "No appointments match your current filter."}
              </p>
            ) : (
              <div className="admin-inquiries-list">
                {filteredAppointments.map((apt) => {
                  const cleanPhone = String(apt.clientPhone || "").replace(/[^\d+]/g, "");
                  const waDigits = cleanPhone.replace(/^\+/, "");
                  const waUrl = waDigits
                    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
                        `Hi ${apt.clientName}, this is Minhaz from RealtorMinhaz confirming your ${apt.meetingType} on ${apt.appointmentDate} at ${apt.appointmentTime}.`
                      )}`
                    : "";
                  const mapUrl = apt.clientAddress
                    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(apt.clientAddress)}`
                    : "";
                  const currentStatus = apt.status || "Pending";

                  return (
                    <article className="admin-inquiry-item admin-appointment-card" key={apt.id}>
                      <div className="admin-inquiry-top">
                        <div>
                          <div className="admin-listing-badges">
                            <span className="appointment-datetime-pill">
                              {apt.appointmentDate} &bull; {apt.appointmentTime}
                            </span>
                            <span className="badge badge-feature">{apt.meetingType}</span>
                            <span className={`badge badge-apt-${currentStatus.toLowerCase()}`}>
                              {currentStatus}
                            </span>
                          </div>
                          <h3>{apt.clientName}</h3>
                          <p className="admin-inquiry-contact">
                            <a href={`tel:${cleanPhone}`}>{apt.clientPhone}</a>
                            {apt.clientEmail ? ` • ${apt.clientEmail}` : ""}
                          </p>
                        </div>

                        <div className="admin-inquiry-head-actions">
                          <select
                            aria-label={`Update appointment status for ${apt.clientName}`}
                            className="admin-status-select"
                            value={currentStatus}
                            onChange={(e) => handleAppointmentStatusChange(apt.id, e.target.value)}
                          >
                            <option value="Pending">Pending</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => handleDeleteAppointment(apt.id)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>

                      {apt.propertyTitle && (
                        <p className="admin-inquiry-budget">
                          <strong>Property / Topic:</strong> {apt.propertyTitle}
                        </p>
                      )}

                      {apt.clientAddress && (
                        <div className="admin-inquiry-address">
                          <div className="address-pin-row">
                            <div className="address-text-group">
                              <span className="address-label">Client / Property Address</span>
                              <strong>{apt.clientAddress}</strong>
                            </div>
                            {mapUrl && (
                              <a
                                href={mapUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="admin-map-link"
                              >
                                View on Map &nearr;
                              </a>
                            )}
                          </div>
                        </div>
                      )}

                      {apt.notes && <p className="admin-inquiry-msg">{apt.notes}</p>}

                      <div className="apt-quick-actions">
                        <a href={`tel:${cleanPhone}`} className="btn btn-outline btn-sm">
                          Call Client
                        </a>
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-gold btn-sm"
                          >
                            Confirm on WhatsApp
                          </a>
                        )}
                      </div>

                      <div className="admin-inquiry-tracking">
                        <span>
                          <strong>IP:</strong> {apt.ipAddress || "Not recorded"}
                        </span>
                        {apt.ipLocation?.summary && (
                          <span>
                            <strong>Loc:</strong> {apt.ipLocation.summary}
                          </span>
                        )}
                        {apt.device && (
                          <span>
                            <strong>Device:</strong> {apt.device}
                          </span>
                        )}
                        <span className="admin-inquiry-date">
                          Booked {new Date(apt.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : activeTab === "properties" ? (
          <div className="admin-workspace-grid">
            {/* Add / Edit Property Form */}
            <section className="admin-card" id="propertyEditorCard">
              <div className="admin-card-head">
                <div>
                  <p className="eyebrow">{editingId ? "Edit Listing" : "Publish New Listing"}</p>
                  <h2>{editingId ? "Update Property Details" : "Add a New Property"}</h2>
                </div>
                {editingId && (
                  <button type="button" className="btn btn-outline btn-sm" onClick={cancelEdit}>
                    Cancel Edit
                  </button>
                )}
              </div>

              <form className="admin-form" onSubmit={handleSaveProperty}>
                {formError && (
                  <div className="admin-alert-error" role="alert">
                    {formError}
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="propTitle">Property Title *</label>
                  <input
                    id="propTitle"
                    type="text"
                    placeholder="e.g. Sunset Ridge Villa"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="propStatus">Listing Status</label>
                    <select
                      id="propStatus"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                    >
                      <option value="sale">For Sale</option>
                      <option value="rent">For Rent</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="propType">Property Type</label>
                    <select
                      id="propType"
                      value={form.type}
                      onChange={(e) => setForm({ ...form, type: e.target.value })}
                    >
                      <option value="House">House</option>
                      <option value="Apartment">Apartment</option>
                      <option value="Villa">Villa</option>
                      <option value="Commercial">Commercial</option>
                      <option value="Land">Land</option>
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="propPrice">Numeric Price (USD) *</label>
                    <input
                      id="propPrice"
                      type="number"
                      min="1"
                      placeholder="e.g. 750000 or 3200"
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="propPriceDisplay">Custom Price Label (optional)</label>
                    <input
                      id="propPriceDisplay"
                      type="text"
                      placeholder="Auto-formatted if empty (e.g. $750,000)"
                      value={form.priceDisplay}
                      onChange={(e) => setForm({ ...form, priceDisplay: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="propLocation">Location / Neighborhood *</label>
                  <input
                    id="propLocation"
                    type="text"
                    placeholder="e.g. Crestview Estates, North District"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    required
                  />
                </div>

                <div className="form-row form-row-4">
                  <div className="form-group">
                    <label htmlFor="propBeds">Beds</label>
                    <input
                      id="propBeds"
                      type="number"
                      min="0"
                      value={form.beds}
                      onChange={(e) => setForm({ ...form, beds: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="propBaths">Baths</label>
                    <input
                      id="propBaths"
                      type="number"
                      min="0"
                      step="0.5"
                      value={form.baths}
                      onChange={(e) => setForm({ ...form, baths: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="propSqft">Sq Ft</label>
                    <input
                      id="propSqft"
                      type="number"
                      min="0"
                      value={form.sqft}
                      onChange={(e) => setForm({ ...form, sqft: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="propYear">Year Built</label>
                    <input
                      id="propYear"
                      type="number"
                      min="1900"
                      max="2035"
                      value={form.yearBuilt}
                      onChange={(e) => setForm({ ...form, yearBuilt: e.target.value })}
                    />
                  </div>
                </div>

                {/* Image Upload & Preview */}
                <div className="form-group">
                  <label>Property Photo</label>
                  <div className="admin-image-box">
                    <div className="admin-image-preview">
                      {form.image ? (
                        <img src={form.image} alt="Property preview" />
                      ) : (
                        <span>No image</span>
                      )}
                    </div>
                    <div className="admin-image-controls">
                      <label className="btn btn-outline btn-sm upload-file-label">
                        {uploading ? "Uploading Photo..." : "Upload Photo from Computer"}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={handleFileUpload}
                          hidden
                          disabled={uploading}
                        />
                      </label>
                      <input
                        type="text"
                        placeholder="Or paste an image URL (/images/... or https://...)"
                        value={form.image}
                        onChange={(e) => setForm({ ...form, image: e.target.value })}
                      />
                      <div className="preset-chips">
                        {PRESET_IMAGES.map((preset) => (
                          <button
                            key={preset.url}
                            type="button"
                            className="preset-chip"
                            onClick={() => setForm({ ...form, image: preset.url })}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="propBadge">Highlight Badge</label>
                    <input
                      id="propBadge"
                      type="text"
                      placeholder="e.g. Signature Listing, Waterfront"
                      value={form.badge}
                      onChange={(e) => setForm({ ...form, badge: e.target.value })}
                    />
                  </div>
                  <div className="form-group checkbox-group">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={form.featured}
                        onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                      />
                      <span>Feature at top of Home Page</span>
                    </label>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="propSummary">Short Card Summary</label>
                  <input
                    id="propSummary"
                    type="text"
                    placeholder="1-sentence highlight shown on property cards (optional)"
                    value={form.summary}
                    onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="propDesc">Full Property Description *</label>
                  <textarea
                    id="propDesc"
                    rows={4}
                    placeholder="Describe architecture, finishes, natural light, neighborhood proximity..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    required
                  ></textarea>
                </div>

                <div className="form-group">
                  <label htmlFor="propAmenities">Amenities (comma separated)</label>
                  <input
                    id="propAmenities"
                    type="text"
                    placeholder="Private Pool, Marble Kitchen, 2-Car Garage"
                    value={form.amenities}
                    onChange={(e) => setForm({ ...form, amenities: e.target.value })}
                  />
                </div>

                <button type="submit" className="btn btn-gold btn-full" disabled={saving || uploading}>
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Property Changes"
                      : "Publish Property to Home Page"}
                </button>
              </form>
            </section>

            {/* Existing Properties List */}
            <section className="admin-card">
              <div className="admin-card-head">
                <div>
                  <p className="eyebrow">Live Catalog</p>
                  <h2>Published Properties</h2>
                </div>
                <input
                  type="search"
                  className="admin-search-input"
                  placeholder="Search listings..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="admin-listings-list">
                {filteredListings.length === 0 ? (
                  <p className="admin-empty-text">No properties match your search.</p>
                ) : (
                  filteredListings.map((prop) => (
                    <article className="admin-listing-row" key={prop.id}>
                      <img src={prop.image} alt={prop.title} className="admin-listing-thumb" />
                      <div className="admin-listing-meta">
                        <div className="admin-listing-badges">
                          <span className={`badge ${prop.status === "rent" ? "badge-rent" : "badge-sale"}`}>
                            {prop.statusLabel}
                          </span>
                          <span className="badge badge-feature">{prop.type}</span>
                          {prop.featured && <span className="badge badge-gold-soft">Featured</span>}
                        </div>
                        <h3>{prop.title}</h3>
                        <p className="admin-listing-loc">{prop.location}</p>
                        <div className="admin-listing-price">
                          <strong>{prop.priceDisplay}</strong> &bull; {prop.beds} bd &bull; {prop.baths} ba &bull;{" "}
                          {Number(prop.sqft || 0).toLocaleString("en-US")} sq ft
                        </div>
                      </div>
                      <div className="admin-listing-actions">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => startEdit(prop)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => handleDeleteProperty(prop)}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          </div>
        ) : (
          <section className="admin-card">
            <div className="admin-card-head">
              <div>
                <p className="eyebrow">Leads &amp; Address Tracker</p>
                <h2>Client Inquiries &amp; Tracked Addresses</h2>
              </div>
              <div className="admin-inquiry-controls">
                <input
                  type="search"
                  className="admin-search-input"
                  placeholder="Search by address, name, email, or IP..."
                  value={inquirySearch}
                  onChange={(e) => setInquirySearch(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleRefreshInquiries}
                  disabled={refreshingInquiries}
                >
                  {refreshingInquiries ? "Refreshing..." : "Refresh"}
                </button>
              </div>
            </div>

            {filteredInquiries.length === 0 ? (
              <p className="admin-empty-text">
                {inquiries.length === 0
                  ? "No inquiries yet. Submissions from the website contact form or property tour modal will appear here with tracked addresses."
                  : "No inquiries match your address or keyword search."}
              </p>
            ) : (
              <div className="admin-inquiries-list">
                {filteredInquiries.map((inq) => {
                  const primaryAddress = inq.address || inq.propertyLocation || "";
                  const mapsUrl = primaryAddress
                    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(primaryAddress)}`
                    : "";
                  const geo = inq.ipLocation || null;
                  const geoSummary = geo?.summary || "";
                  const hasCoords =
                    typeof geo?.latitude === "number" && typeof geo?.longitude === "number";
                  const ipMapUrl = hasCoords
                    ? `https://www.google.com/maps?q=${geo.latitude},${geo.longitude}`
                    : geoSummary && !geoSummary.includes("Offline") && !geoSummary.includes("unavailable")
                      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(geoSummary)}`
                      : "";
                  const currentStatus = inq.status || "New";

                  return (
                    <article className="admin-inquiry-item" key={inq.id}>
                      <div className="admin-inquiry-top">
                        <div>
                          <div className="admin-listing-badges">
                            <span className="badge badge-sale">{inq.inquiryType}</span>
                            <span className={`badge badge-status-${currentStatus.toLowerCase()}`}>
                              {currentStatus}
                            </span>
                          </div>
                          <h3>{inq.name}</h3>
                          <p className="admin-inquiry-contact">
                            {inq.phone} &bull; {inq.email}
                          </p>
                        </div>
                        <div className="admin-inquiry-head-actions">
                          <select
                            aria-label={`Update status for ${inq.name}`}
                            className="admin-status-select"
                            value={currentStatus}
                            onChange={(e) => handleInquiryStatusChange(inq.id, e.target.value)}
                          >
                            <option value="New">New</option>
                            <option value="Contacted">Contacted</option>
                            <option value="Scheduled">Scheduled</option>
                            <option value="Closed">Closed</option>
                          </select>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => handleDeleteInquiry(inq.id)}
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>

                      <div className="admin-inquiry-address">
                        <div className="address-pin-row">
                          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                            <path
                              d="M10 17.5C10 17.5 15.5 12.8 15.5 8.2C15.5 5.1 13 2.5 10 2.5C7 2.5 4.5 5.1 4.5 8.2C4.5 12.8 10 17.5 10 17.5Z"
                              stroke="currentColor"
                              strokeWidth="1.5"
                            />
                            <circle cx="10" cy="8.2" r="2" stroke="currentColor" strokeWidth="1.5" />
                          </svg>
                          <div className="address-text-group">
                            <span className="address-label">Tracked Inquiry Address</span>
                            <strong>{primaryAddress || "Not provided by visitor"}</strong>
                          </div>
                          {mapsUrl && (
                            <a
                              href={mapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="admin-map-link"
                            >
                              View on Map &nearr;
                            </a>
                          )}
                        </div>
                        {inq.propertyLocation && inq.address && inq.propertyLocation !== inq.address && (
                          <p className="address-secondary">
                            <strong>Listing Location:</strong> {inq.propertyLocation}
                          </p>
                        )}
                      </div>

                      {inq.budget && (
                        <p className="admin-inquiry-budget">
                          <strong>Property / Budget:</strong> {inq.budget}
                        </p>
                      )}
                      {inq.preferredDate && (
                        <p className="admin-inquiry-budget">
                          <strong>Preferred Tour Date:</strong> {inq.preferredDate}
                        </p>
                      )}
                      {inq.message && <p className="admin-inquiry-msg">{inq.message}</p>}

                      <div className="admin-ip-geo">
                        <div className="ip-geo-header">
                          <div>
                            <span className="ip-geo-label">Silent IP Location (Visitor Unaware)</span>
                            <strong className="ip-geo-summary">
                              {geoSummary || "Pending or unavailable"}
                            </strong>
                          </div>
                          {ipMapUrl && (
                            <a
                              href={ipMapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="admin-map-link"
                            >
                              IP Map Pin &nearr;
                            </a>
                          )}
                        </div>
                        <div className="ip-geo-meta">
                          <span>
                            <strong>IP:</strong> {inq.ipAddress || "Not recorded"}
                          </span>
                          {geo?.isp && (
                            <span>
                              <strong>ISP:</strong> {geo.isp}
                            </span>
                          )}
                          {geo?.timezone && (
                            <span>
                              <strong>TZ:</strong> {geo.timezone}
                            </span>
                          )}
                          {inq.device && (
                            <span>
                              <strong>Device:</strong> {inq.device}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="admin-inquiry-tracking">
                        {inq.sourceUrl && (
                          <span className="tracking-source" title={inq.sourceUrl}>
                            <strong>Page:</strong> {inq.sourceUrl}
                          </span>
                        )}
                        <span className="admin-inquiry-date">
                          {new Date(inq.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {toast && (
        <div className="toast-container" aria-live="polite">
          <div className="toast">{toast}</div>
        </div>
      )}
    </div>
  );
}
