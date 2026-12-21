"use client";

import { useState, useEffect, useMemo } from "react";
import MortgageCalculator from "./MortgageCalculator";
import PropertyModal from "./PropertyModal";
import SavedDrawer from "./SavedDrawer";
import ContactSection, { SOCIAL_CHANNELS, SocialIcon } from "./ContactSection";
import AppointmentSection from "./AppointmentSection";
import ThemeToggle from "./ThemeToggle";

const STORAGE_KEY = "realtorminhaz_saved";

export default function HomeClient({ initialProperties }) {
  const [properties, setProperties] = useState(initialProperties || []);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [heroIntent, setHeroIntent] = useState("sale");
  const [heroKeywordInput, setHeroKeywordInput] = useState("");
  const [heroTypeInput, setHeroTypeInput] = useState("all");
  const [heroBudgetInput, setHeroBudgetInput] = useState("all");

  const [activeFilter, setActiveFilter] = useState("all");
  const [keyword, setKeyword] = useState("");
  const [typeOverride, setTypeOverride] = useState("all");
  const [budgetMax, setBudgetMax] = useState("all");
  const [sortBy, setSortBy] = useState("featured");

  const [savedIds, setSavedIds] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeProperty, setActiveProperty] = useState(null);
  const [calcExternalPrice, setCalcExternalPrice] = useState(null);
  const [contactPrefill, setContactPrefill] = useState(null);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) setSavedIds(parsed);
    } catch {
      // Ignore storage read errors
    }
  }, []);

  // Keep fresh with latest server properties on mount
  useEffect(() => {
    let cancelled = false;
    fetch("/api/properties", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && Array.isArray(data.properties)) {
          setProperties(data.properties);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (activeProperty || drawerOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [activeProperty, drawerOpen]);

  function showToast(message) {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }

  function persistSaved(nextIds) {
    setSavedIds(nextIds);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextIds));
    } catch {
      // Ignore storage quota errors
    }
  }

  function toggleSaved(id) {
    const exists = savedIds.includes(id);
    if (exists) {
      persistSaved(savedIds.filter((item) => item !== id));
      showToast("Removed from Saved Properties.");
    } else {
      persistSaved([...savedIds, id]);
      showToast("Added to your Saved Properties shortlist.");
    }
  }

  const availableTypes = useMemo(() => {
    const base = ["House", "Apartment", "Villa", "Commercial"];
    const dynamic = properties.map((p) => p.type).filter(Boolean);
    return Array.from(new Set([...base, ...dynamic]));
  }, [properties]);

  const filteredProperties = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const list = properties.filter((item) => {
      if (activeFilter !== "all") {
        const [field, val] = activeFilter.split(":");
        if (field === "status" && item.status !== val) return false;
        if (field === "type" && item.type !== val) return false;
      }

      if (typeOverride !== "all" && item.type !== typeOverride) {
        return false;
      }

      if (budgetMax !== "all") {
        const maxVal = Number(budgetMax);
        if (Number.isFinite(maxVal) && item.price > maxVal) return false;
      }

      if (q) {
        const searchable = `${item.title} ${item.location} ${item.type} ${item.summary} ${item.description}`.toLowerCase();
        if (!searchable.includes(q)) return false;
      }

      return true;
    });

    const sorted = [...list];
    if (sortBy === "price-asc") {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-desc") {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === "newest") {
      sorted.sort((a, b) => (b.yearBuilt || 0) - (a.yearBuilt || 0));
    } else {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    }

    return sorted;
  }, [properties, activeFilter, keyword, typeOverride, budgetMax, sortBy]);

  const savedProperties = useMemo(() => {
    return savedIds
      .map((id) => properties.find((p) => p.id === id))
      .filter(Boolean);
  }, [savedIds, properties]);

  const hasCustomFilters =
    activeFilter !== "all" ||
    keyword.trim() !== "" ||
    typeOverride !== "all" ||
    budgetMax !== "all";

  function resetAllFilters() {
    setActiveFilter("all");
    setKeyword("");
    setTypeOverride("all");
    setBudgetMax("all");
    setHeroKeywordInput("");
    setHeroTypeInput("all");
    setHeroBudgetInput("all");
  }

  function handleHeroTab(intent) {
    setHeroIntent(intent);
    if (intent === "sell") {
      setContactPrefill({
        inquiryType: "Sell / Free Valuation",
        budget: "",
        message: "Hi Minhaz, I would like to request a free property valuation for selling my home."
      });
      document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
      showToast("Ready for your free property valuation with Minhaz.");
    } else if (intent === "rent") {
      setActiveFilter("status:rent");
    } else {
      setActiveFilter("status:sale");
    }
  }

  function handleHeroSearchSubmit(e) {
    e.preventDefault();
    setKeyword(heroKeywordInput);
    setTypeOverride(heroTypeInput);
    setBudgetMax(heroBudgetInput);
    document.getElementById("properties")?.scrollIntoView({ behavior: "smooth" });
  }

  function prefillForProperty(prop) {
    setContactPrefill({
      inquiryType:
        prop.status === "rent"
          ? "Rent / Lease Inquiry"
          : prop.type === "Commercial"
            ? "Investment / Commercial"
            : "Buy a Property",
      budget: `${prop.title} (${prop.priceDisplay})`,
      address: prop.location || "",
      message: `Hi Minhaz, I would like to learn more and schedule a viewing for ${prop.title} in ${prop.location}.`
    });
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <>
      {/* Sticky Navigation Header */}
      <header className={`header ${scrolled ? "scrolled" : ""}`}>
        <div className="container header-inner">
          <a href="#top" className="brand" aria-label="RealtorMinhaz Home">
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
              <span className="brand-tag">Real Estate Advisory</span>
            </span>
          </a>

          <nav className="nav-desktop" aria-label="Primary Navigation">
            <a href="#properties" className="nav-link">Properties</a>
            <a href="#services" className="nav-link">Services</a>
            <a href="#about" className="nav-link">About Minhaz</a>
            <a href="#calculator" className="nav-link">Calculator</a>
            <a href="#appointment" className="nav-link">Appointments</a>
            <a href="#contact" className="nav-link">Contact</a>
          </nav>

          <div className="header-actions">
            <ThemeToggle />

            <button
              type="button"
              className="saved-trigger"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open saved properties"
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M12 20.5C12 20.5 4 15.1 4 9.3C4 6.6 6.1 4.5 8.8 4.5C10.3 4.5 11.4 5.2 12 6.2C12.6 5.2 13.7 4.5 15.2 4.5C17.9 4.5 20 6.6 20 9.3C20 15.1 12 20.5 12 20.5Z"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="saved-label">Saved</span>
              <span className="saved-count">{savedProperties.length}</span>
            </button>

            <a href="#appointment" className="btn btn-gold btn-sm header-cta">
              Book Appointment
            </a>

            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              <span></span>
              <span></span>
              <span></span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="mobile-nav">
            <div className="container mobile-nav-inner">
              <a href="#properties" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
                Properties
              </a>
              <a href="#services" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
                Services
              </a>
              <a href="#about" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
                About Minhaz
              </a>
              <a href="#calculator" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
                Mortgage Calculator
              </a>
              <a href="#appointment" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
                Book Appointment
              </a>
              <a href="#contact" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
                Contact &amp; Valuation
              </a>
              <a
                href="#appointment"
                className="btn btn-gold mobile-nav-cta"
                onClick={() => setMobileMenuOpen(false)}
              >
                Book Appointment
              </a>
            </div>
          </div>
        )}
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="hero" aria-label="Welcome to RealtorMinhaz">
          <div className="hero-media">
            <img
              src="/images/hero-villa.png"
              alt="Contemporary luxury residence illuminated at twilight with reflecting pool"
              className="hero-img"
            />
            <div className="hero-scrim" aria-hidden="true"></div>
          </div>

          <div className="container hero-content">
            <div className="hero-copy">
              <p className="eyebrow">RealtorMinhaz &bull; Modern Real Estate</p>
              <h1 className="hero-title">
                Curated Homes.<br />Personal Guidance.
              </h1>
              <p className="hero-subtitle">
                Founded by Minhaz to bring clarity, integrity, and thoughtful architectural curation to every move—whether you are buying your first residence, leasing a retreat, or listing a prized asset.
              </p>
            </div>

            <div className="hero-search-card" role="search" aria-label="Search properties">
              <div className="search-tabs" role="tablist" aria-label="Property intent">
                <button
                  type="button"
                  className={`search-tab ${heroIntent === "sale" ? "active" : ""}`}
                  role="tab"
                  aria-selected={heroIntent === "sale"}
                  onClick={() => handleHeroTab("sale")}
                >
                  Buy
                </button>
                <button
                  type="button"
                  className={`search-tab ${heroIntent === "rent" ? "active" : ""}`}
                  role="tab"
                  aria-selected={heroIntent === "rent"}
                  onClick={() => handleHeroTab("rent")}
                >
                  Rent
                </button>
                <button
                  type="button"
                  className={`search-tab ${heroIntent === "sell" ? "active" : ""}`}
                  role="tab"
                  aria-selected={heroIntent === "sell"}
                  onClick={() => handleHeroTab("sell")}
                >
                  Sell with Minhaz
                </button>
              </div>

              <form className="hero-search-form" onSubmit={handleHeroSearchSubmit}>
                <div className="search-field search-field-wide">
                  <label htmlFor="heroKeyword">Neighborhood or Property Name</label>
                  <input
                    type="text"
                    id="heroKeyword"
                    placeholder="e.g. Crestview, Skyline, Waterfront..."
                    value={heroKeywordInput}
                    onChange={(e) => setHeroKeywordInput(e.target.value)}
                    autoComplete="off"
                  />
                </div>

                <div className="search-field">
                  <label htmlFor="heroType">Property Type</label>
                  <select
                    id="heroType"
                    value={heroTypeInput}
                    onChange={(e) => setHeroTypeInput(e.target.value)}
                  >
                    <option value="all">All Types</option>
                    {availableTypes.map((typeName) => (
                      <option key={typeName} value={typeName}>
                        {typeName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="search-field">
                  <label htmlFor="heroBudget">Max Budget</label>
                  <select
                    id="heroBudget"
                    value={heroBudgetInput}
                    onChange={(e) => setHeroBudgetInput(e.target.value)}
                  >
                    <option value="all">Any Budget</option>
                    <option value="4000">Up to $4,000/mo (Rent)</option>
                    <option value="550000">Up to $550,000</option>
                    <option value="850000">Up to $850,000</option>
                    <option value="1250000">Up to $1,250,000</option>
                  </select>
                </div>

                <button type="submit" className="btn btn-gold hero-search-btn">
                  <span>Explore Listings</span>
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path
                      d="M4.5 10H15.5M15.5 10L11 5.5M15.5 10L11 14.5"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </form>
            </div>

            <div className="hero-trust-strip" aria-label="RealtorMinhaz commitments">
              <div className="trust-item">
                <span className="trust-dot" aria-hidden="true"></span>
                <span>100% Verified Listings</span>
              </div>
              <div className="trust-item">
                <span className="trust-dot" aria-hidden="true"></span>
                <span>Direct 1-on-1 Advisory with Minhaz</span>
              </div>
              <div className="trust-item">
                <span className="trust-dot" aria-hidden="true"></span>
                <span>Transparent Market Pricing</span>
              </div>
              <div className="trust-item">
                <span className="trust-dot" aria-hidden="true"></span>
                <span>7-Day Private Viewing Support</span>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Properties Section */}
        <section className="section properties-section" id="properties">
          <div className="container">
            <div className="section-header-row">
              <div>
                <p className="eyebrow">Curated Portfolio</p>
                <h2 className="section-title">Featured Properties</h2>
                <p className="section-subtitle">
                  Every listing is personally vetted by Minhaz for natural light, build quality, and long-term neighborhood value.
                </p>
              </div>
              <div className="sort-wrap">
                <label htmlFor="sortSelect" className="sort-label">
                  Sort by
                </label>
                <select
                  id="sortSelect"
                  className="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="featured">Featured First</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="newest">Newest Built</option>
                </select>
              </div>
            </div>

            <div className="filter-bar">
              <div className="filter-pills" role="group" aria-label="Filter properties">
                <button
                  type="button"
                  className={`filter-pill ${activeFilter === "all" ? "active" : ""}`}
                  onClick={() => {
                    setTypeOverride("all");
                    setActiveFilter("all");
                  }}
                >
                  All
                </button>
                <button
                  type="button"
                  className={`filter-pill ${activeFilter === "status:sale" ? "active" : ""}`}
                  onClick={() => {
                    setTypeOverride("all");
                    setActiveFilter("status:sale");
                  }}
                >
                  For Sale
                </button>
                <button
                  type="button"
                  className={`filter-pill ${activeFilter === "status:rent" ? "active" : ""}`}
                  onClick={() => {
                    setTypeOverride("all");
                    setActiveFilter("status:rent");
                  }}
                >
                  For Rent
                </button>
                {availableTypes.map((typeName) => (
                  <button
                    key={typeName}
                    type="button"
                    className={`filter-pill ${activeFilter === `type:${typeName}` ? "active" : ""}`}
                    onClick={() => {
                      setTypeOverride("all");
                      setActiveFilter(`type:${typeName}`);
                    }}
                  >
                    {typeName}
                  </button>
                ))}
              </div>

              <div className="filter-meta">
                <span className="results-count">
                  Showing {filteredProperties.length}{" "}
                  {filteredProperties.length === 1 ? "property" : "properties"}
                </span>
                {hasCustomFilters && (
                  <button
                    type="button"
                    className="clear-filters-btn"
                    onClick={resetAllFilters}
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </div>

            {filteredProperties.length > 0 ? (
              <div className="property-grid" aria-live="polite">
                {filteredProperties.map((prop) => {
                  const isSaved = savedIds.includes(prop.id);
                  return (
                    <article className="property-card" key={prop.id}>
                      <div className="card-media">
                        <img src={prop.image} alt={prop.title} loading="lazy" />
                        <div className="card-badges">
                          <span className={`badge ${prop.status === "rent" ? "badge-rent" : "badge-sale"}`}>
                            {prop.statusLabel}
                          </span>
                          <span className="badge badge-feature">{prop.badge}</span>
                        </div>
                        <button
                          type="button"
                          className={`save-btn ${isSaved ? "saved" : ""}`}
                          onClick={() => toggleSaved(prop.id)}
                          aria-label={isSaved ? "Remove from saved properties" : "Save property"}
                          aria-pressed={isSaved}
                        >
                          <svg viewBox="0 0 24 24" fill={isSaved ? "currentColor" : "none"} aria-hidden="true">
                            <path
                              d="M12 20.5C12 20.5 4 15.1 4 9.3C4 6.6 6.1 4.5 8.8 4.5C10.3 4.5 11.4 5.2 12 6.2C12.6 5.2 13.7 4.5 15.2 4.5C17.9 4.5 20 6.6 20 9.3C20 15.1 12 20.5 12 20.5Z"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      </div>

                      <div className="card-body">
                        <div className="card-price-row">
                          <span className="card-price">{prop.priceDisplay}</span>
                          <span className="card-type">{prop.type}</span>
                        </div>
                        <h3 className="card-title">{prop.title}</h3>
                        <p className="card-location">
                          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                            <path
                              d="M10 17.5C10 17.5 15.5 12.8 15.5 8.2C15.5 5.1 13 2.5 10 2.5C7 2.5 4.5 5.1 4.5 8.2C4.5 12.8 10 17.5 10 17.5Z"
                              stroke="currentColor"
                              strokeWidth="1.5"
                            />
                            <circle cx="10" cy="8.2" r="2" stroke="currentColor" strokeWidth="1.5" />
                          </svg>
                          <span>{prop.location}</span>
                        </p>
                        <p className="card-summary">{prop.summary}</p>

                        <div className="card-specs">
                          {prop.beds > 0 && <span>{prop.beds} Beds</span>}
                          <span>{prop.baths} Baths</span>
                          <span>{Number(prop.sqft || 0).toLocaleString("en-US")} sq ft</span>
                        </div>

                        <div className="card-actions">
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => setActiveProperty(prop)}
                          >
                            View Details
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => prefillForProperty(prop)}
                          >
                            Inquire
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state">
                <h3>No matching properties found</h3>
                <p>
                  Try clearing one of your search filters or tell Minhaz what you are looking for—we also source off-market homes.
                </p>
                <div className="empty-state-actions">
                  <button type="button" className="btn btn-outline" onClick={resetAllFilters}>
                    Show All Properties
                  </button>
                  <a href="#contact" className="btn btn-gold">
                    Request Custom Search
                  </a>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Services Section */}
        <section className="section services-section" id="services">
          <div className="container">
            <div className="section-header-center">
              <p className="eyebrow">How We Help</p>
              <h2 className="section-title">Tailored Real Estate Services</h2>
              <p className="section-subtitle">
                Boutique attention from your first conversation to closing day—built around your timeline and financial goals.
              </p>
            </div>

            <div className="services-grid">
              <article className="service-card">
                <div className="service-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M3 10.5L12 3L21 10.5V20C21 20.55 20.55 21 20 21H4C3.45 21 3 20.55 3 20V10.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                    <path d="M9 21V13H15V21" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                  </svg>
                </div>
                <h3>Residential Buying</h3>
                <p>Shortlisted viewings, neighborhood pricing comparisons, inspection guidance, and disciplined offer negotiation.</p>
                <a
                  href="#contact"
                  className="service-link"
                  onClick={() => setContactPrefill({ inquiryType: "Buy a Property" })}
                >
                  Start Buying &rarr;
                </a>
              </article>

              <article className="service-card">
                <div className="service-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M4 19L10 13L14 17L20 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M16 9H20V13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <h3>Property Selling</h3>
                <p>Accurate market valuation, architectural photography, staging advice, and targeted digital launch campaigns.</p>
                <a
                  href="#contact"
                  className="service-link"
                  onClick={() => setContactPrefill({ inquiryType: "Sell / Free Valuation" })}
                >
                  Request Valuation &rarr;
                </a>
              </article>

              <article className="service-card">
                <div className="service-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <circle cx="8.5" cy="14.5" r="3.5" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M11.2 12.2L19.5 4.5M19.5 4.5H16M19.5 4.5V8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <h3>Rentals &amp; Leasing</h3>
                <p>Move-in-ready residences and quality tenant placement with clear lease terms and fast turnaround.</p>
                <a
                  href="#contact"
                  className="service-link"
                  onClick={() => setContactPrefill({ inquiryType: "Rent / Lease Inquiry" })}
                >
                  Explore Leasing &rarr;
                </a>
              </article>

              <article className="service-card">
                <div className="service-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M9 12H15M12 9V15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </div>
                <h3>Investment &amp; Commercial</h3>
                <p>Yield modeling, commercial space sourcing, and growth-corridor advisory for long-term portfolio builders.</p>
                <a
                  href="#contact"
                  className="service-link"
                  onClick={() => setContactPrefill({ inquiryType: "Investment / Commercial" })}
                >
                  Discuss Portfolio &rarr;
                </a>
              </article>
            </div>
          </div>
        </section>

        {/* About Minhaz Section */}
        <section className="section about-section" id="about">
          <div className="container about-grid">
            <div className="about-visual">
              <div className="about-image-frame">
                <img
                  src="/images/about-studio.png"
                  alt="RealtorMinhaz advisory studio desk with architectural blueprints and keys"
                  className="about-img"
                />
              </div>
              <div className="about-badge-card">
                <span className="about-badge-eyebrow">Founder-Led Agency</span>
                <strong>RealtorMinhaz Advisory</strong>
                <p>Direct accountability from Minhaz on every tour, offer, and closing.</p>
              </div>
            </div>

            <div className="about-copy">
              <p className="eyebrow">Meet The Founder</p>
              <h2 className="section-title">A New Standard of Personal Real Estate Service</h2>
              <p className="about-lead">
                Minhaz launched <strong>RealtorMinhaz</strong> with a simple conviction: buying or selling a property shouldn&rsquo;t feel rushed, opaque, or transactional.
              </p>
              <p className="about-body">
                As an independent, founder-led brokerage, you never get passed off to a junior call center. Minhaz works directly with every client—analyzing comparable sales line by line, spotting build-quality details during walkthroughs, and negotiating calmly so you make decisions with complete confidence.
              </p>

              <div className="pillars-list">
                <div className="pillar-item">
                  <span className="pillar-num">01</span>
                  <div>
                    <h4>Honest Market Advice</h4>
                    <p>Data-backed pricing insights and candid feedback—even when the best advice is to wait.</p>
                  </div>
                </div>
                <div className="pillar-item">
                  <span className="pillar-num">02</span>
                  <div>
                    <h4>Modern Digital Presentation</h4>
                    <p>Clean architectural storytelling and qualified buyer outreach that elevates every listing.</p>
                  </div>
                </div>
                <div className="pillar-item">
                  <span className="pillar-num">03</span>
                  <div>
                    <h4>Stress-Free Closing</h4>
                    <p>Coordinated timelines across inspections, lenders, and paperwork right through key handover.</p>
                  </div>
                </div>
              </div>

              <div className="about-actions">
                <a href="#contact" className="btn btn-primary">
                  Schedule a Call with Minhaz
                </a>
                <a href="#properties" className="btn btn-outline">
                  Browse Listings
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Editorial Strip */}
        <section className="section process-section" aria-label="How RealtorMinhaz works">
          <div className="container">
            <div className="process-header">
              <div>
                <p className="eyebrow eyebrow-gold">The Process</p>
                <h2 className="section-title section-title-light">Four Calm Steps to Your Next Address</h2>
              </div>
              <p className="process-intro">
                Clear milestones, proactive updates, and zero guesswork from day one.
              </p>
            </div>

            <div className="process-grid">
              <div className="process-step">
                <span className="step-index">01</span>
                <h3>Discovery Call</h3>
                <p>We align on your lifestyle priorities, target neighborhoods, and comfortable budget range.</p>
              </div>
              <div className="process-step">
                <span className="step-index">02</span>
                <h3>Private Tours</h3>
                <p>Walk curated properties in person or via live video with candid build and value commentary.</p>
              </div>
              <div className="process-step">
                <span className="step-index">03</span>
                <h3>Smart Negotiation</h3>
                <p>Structured offers backed by recent comparable sales and protective inspection contingencies.</p>
              </div>
              <div className="process-step">
                <span className="step-index">04</span>
                <h3>Keys in Hand</h3>
                <p>Smooth coordination with inspectors, attorneys, and lenders straight through closing day.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Mortgage Calculator */}
        <MortgageCalculator
          externalPrice={calcExternalPrice}
          onDiscussFinancing={({ price, downPercent, loanYears, monthlyFormatted }) => {
            const formattedPrice = new Intl.NumberFormat("en-US", {
              style: "currency",
              currency: "USD",
              maximumFractionDigits: 0
            }).format(price);
            setContactPrefill({
              inquiryType: "Buy a Property",
              budget: formattedPrice,
              message: `Hi Minhaz, I estimated a ${monthlyFormatted}/mo payment on a ${formattedPrice} budget (${downPercent}% down, ${loanYears}-year term). Let's review matching homes.`
            });
          }}
        />

        {/* Client Perspectives Section */}
        <section className="section testimonials-section" aria-label="Client testimonials">
          <div className="container">
            <div className="section-header-center">
              <p className="eyebrow">Client Experience</p>
              <h2 className="section-title">What Clients Value Most</h2>
            </div>

            <div className="testimonials-grid">
              <blockquote className="testimonial-card">
                <div className="stars" aria-label="5 out of 5 stars">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
                <p className="quote-text">
                  &ldquo;Minhaz took the time to compare recent neighborhood sales with us before we made an offer. Zero pressure, quick answers, and an effortless closing.&rdquo;
                </p>
                <footer className="quote-author">
                  <strong>Tariq &amp; Nadia H.</strong>
                  <span>First-Time Homebuyers</span>
                </footer>
              </blockquote>

              <blockquote className="testimonial-card">
                <div className="stars" aria-label="5 out of 5 stars">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
                <p className="quote-text">
                  &ldquo;Every tour felt thoughtfully curated instead of overwhelming. Minhaz pointed out natural light and maintenance details we would have missed on our own.&rdquo;
                </p>
                <footer className="quote-author">
                  <strong>Daniel Mercer</strong>
                  <span>Townhouse Buyer</span>
                </footer>
              </blockquote>

              <blockquote className="testimonial-card">
                <div className="stars" aria-label="5 out of 5 stars">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
                <p className="quote-text">
                  &ldquo;From staging tips to photography and transparent weekly updates, RealtorMinhaz handled our property sale with genuine care and professionalism.&rdquo;
                </p>
                <footer className="quote-author">
                  <strong>Farhana Karim</strong>
                  <span>Property Seller</span>
                </footer>
              </blockquote>
            </div>
          </div>
        </section>

        {/* Appointment Booking Section */}
        <AppointmentSection properties={properties} onShowToast={showToast} />

        {/* Contact & Free Valuation Section */}
        <ContactSection prefill={contactPrefill} onShowToast={showToast} />
      </main>

      {/* Footer */}
      <footer className="footer">
        <div className="container footer-grid">
          <div className="footer-brand">
            <a href="#top" className="brand brand-light">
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
                <span className="brand-tag">Modern Real Estate</span>
              </span>
            </a>
            <p className="footer-desc">
              Curated residential, commercial, and waterfront properties backed by honest, founder-led advisory from Minhaz.
            </p>
            <div className="footer-socials" aria-label="Social media and direct contact">
              {SOCIAL_CHANNELS.map((channel) => (
                <a
                  key={channel.id}
                  href={channel.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-link"
                  aria-label={channel.label}
                  title={channel.label}
                >
                  <SocialIcon id={channel.id} />
                </a>
              ))}
            </div>
          </div>

          <div className="footer-col">
            <h4>Explore</h4>
            <ul>
              <li><a href="#properties">Featured Properties</a></li>
              <li><a href="#services">Our Services</a></li>
              <li><a href="#about">About Minhaz</a></li>
              <li><a href="#calculator">Mortgage Calculator</a></li>
              <li><a href="#appointment">Book Appointment</a></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Property Types</h4>
            <ul>
              <li>
                <a href="#properties" onClick={() => setActiveFilter("type:Villa")}>
                  Luxury Villas
                </a>
              </li>
              <li>
                <a href="#properties" onClick={() => setActiveFilter("type:Apartment")}>
                  Apartments &amp; Penthouses
                </a>
              </li>
              <li>
                <a href="#properties" onClick={() => setActiveFilter("type:House")}>
                  Modern Townhouses
                </a>
              </li>
              <li>
                <a href="#properties" onClick={() => setActiveFilter("type:Commercial")}>
                  Commercial Spaces
                </a>
              </li>
            </ul>
          </div>

          <div className="footer-col footer-newsletter">
            <h4>New Listing Alerts</h4>
            <p>Get notified first when Minhaz adds a curated home or off-market opportunity.</p>
            <form
              className="newsletter-form"
              onSubmit={(e) => {
                e.preventDefault();
                if (!newsletterEmail.trim()) return;
                showToast("Subscribed to RealtorMinhaz new listing alerts.");
                setNewsletterEmail("");
              }}
            >
              <label htmlFor="newsletterEmail" className="sr-only">
                Email address
              </label>
              <input
                type="email"
                id="newsletterEmail"
                placeholder="Enter your email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-gold btn-sm">
                Join
              </button>
            </form>
          </div>
        </div>

        <div className="container footer-bottom">
          <p>&copy; 2026 RealtorMinhaz. All rights reserved.</p>
          <p className="footer-credit">Personal Real Estate Advisory by Minhaz</p>
        </div>
      </footer>

      <PropertyModal
        property={activeProperty}
        onClose={() => setActiveProperty(null)}
        onEstimateMortgage={(prop) => {
          setActiveProperty(null);
          setCalcExternalPrice(prop.price);
          document.getElementById("calculator")?.scrollIntoView({ behavior: "smooth" });
          showToast(`Mortgage estimator updated for ${prop.title}.`);
        }}
        onInquireLease={(prop) => {
          setActiveProperty(null);
          prefillForProperty(prop);
        }}
        onShowToast={showToast}
      />

      <SavedDrawer
        isOpen={drawerOpen}
        savedProperties={savedProperties}
        onClose={() => setDrawerOpen(false)}
        onViewProperty={(prop) => setActiveProperty(prop)}
        onRemoveProperty={(id) => toggleSaved(id)}
        onInquireAll={(items) => {
          if (items.length > 0) {
            setContactPrefill({
              inquiryType: "Buy a Property",
              address: items.map((p) => p.location).filter(Boolean).join("; "),
              message: `Hi Minhaz, I saved these properties and would like to arrange viewings: ${items
                .map((p) => p.title)
                .join(", ")}.`
            });
          }
        }}
      />

      {/* Toast Notifications */}
      <div className="toast-container" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => (
          <div className="toast" key={toast.id}>
            {toast.message}
          </div>
        ))}
      </div>
    </>
  );
}
