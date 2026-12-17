import fs from "fs/promises";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const PROPERTIES_FILE = path.join(DATA_DIR, "properties.json");

const SEED_PROPERTIES = [
  {
    id: "rm-01",
    title: "The Emerald Courtyard Villa",
    status: "sale",
    statusLabel: "For Sale",
    type: "Villa",
    price: 845000,
    priceDisplay: "$845,000",
    location: "Crestview Estates, North District",
    beds: 4,
    baths: 4,
    sqft: 3450,
    yearBuilt: 2024,
    featured: true,
    badge: "Signature Listing",
    image: "/images/prop-villa.png",
    summary:
      "Sunlit travertine architecture framing a private lap pool, double-height living gallery, and landscaped courtyard.",
    description:
      "Designed for effortless indoor-outdoor living, The Emerald Courtyard Villa pairs warm limestone and dark bronze glazing with serene courtyard gardens. A chef's kitchen with integrated appliances opens directly onto a shaded dining terrace and heated saltwater pool.",
    amenities: [
      "Private Heated Pool",
      "Chef's Marble Kitchen",
      "Double-Height Gallery",
      "2-Car EV Garage",
      "Smart Climate Zoning",
      "Landscaped Courtyard"
    ]
  },
  {
    id: "rm-02",
    title: "Skyline Terrace Penthouse",
    status: "sale",
    statusLabel: "For Sale",
    type: "Apartment",
    price: 620000,
    priceDisplay: "$620,000",
    location: "Downtown Arts & Financial Quarter",
    beds: 3,
    baths: 3,
    sqft: 2280,
    yearBuilt: 2025,
    featured: true,
    badge: "Penthouse",
    image: "/images/prop-penthouse.png",
    summary:
      "Corner-aspect penthouse with panoramic golden-hour skyline views, private wrap-around terrace, and white-oak millwork.",
    description:
      "Perched atop an intimate boutique tower, Skyline Terrace Penthouse offers unobstructed city vistas through floor-to-ceiling acoustic glass. Features include bespoke European cabinetry, a primary suite with soaking tub, and private elevator vestibule access.",
    amenities: [
      "Panoramic Skyline Views",
      "Private Wrap-Around Terrace",
      "Direct Elevator Access",
      "Concierge & Security",
      "Custom Oak Millwork",
      "Wine Storage Alcove"
    ]
  },
  {
    id: "rm-03",
    title: "Oakridge Modern Townhouse",
    status: "sale",
    statusLabel: "For Sale",
    type: "House",
    price: 495000,
    priceDisplay: "$495,000",
    location: "Oakridge Parkside, West End",
    beds: 3,
    baths: 2.5,
    sqft: 2100,
    yearBuilt: 2023,
    featured: true,
    badge: "Move-In Ready",
    image: "/images/prop-townhouse.png",
    summary:
      "Contemporary brick-and-cedar residence steps from tree-lined parks, featuring a sunlit loft study and private garden.",
    description:
      "Thoughtfully crafted across three bright levels, Oakridge Modern Townhouse blends timeless warm brickwork with crisp modern proportions. Enjoy a ground-floor entertaining suite, top-floor home office, and private rear garden patio just minutes from neighborhood cafes.",
    amenities: [
      "Private Rear Patio",
      "Dedicated Home Office",
      "Wide-Plank White Oak Floors",
      "Energy-Star Glazing",
      "Walkable Park Access",
      "Custom Mudroom Storage"
    ]
  },
  {
    id: "rm-04",
    title: "The Atelier Residence",
    status: "rent",
    statusLabel: "For Rent",
    type: "Apartment",
    price: 2850,
    priceDisplay: "$2,850/mo",
    location: "Midtown Gallery District",
    beds: 2,
    baths: 2,
    sqft: 1350,
    yearBuilt: 2024,
    featured: false,
    badge: "New Lease",
    image: "/images/prop-apartment.png",
    summary:
      "Refined open-concept apartment with veined stone island, brass pendant lighting, and sunlit balcony.",
    description:
      "Ideal for professionals seeking calm design in the heart of Midtown, The Atelier Residence showcases warm oak cabinetry, fluted glass partitions, and generous natural light. Includes reserved underground parking and resident rooftop lounge access.",
    amenities: [
      "Veined Marble Island",
      "In-Unit Laundry Suite",
      "Resident Rooftop Lounge",
      "Reserved Underground Parking",
      "Pet-Friendly Building",
      "High-Speed Fiber Ready"
    ]
  },
  {
    id: "rm-05",
    title: "Meridian Glass Pavilion",
    status: "sale",
    statusLabel: "For Sale",
    type: "Commercial",
    price: 1150000,
    priceDisplay: "$1,150,000",
    location: "Commerce Boulevard Corridor",
    beds: 0,
    baths: 4,
    sqft: 4800,
    yearBuilt: 2024,
    featured: true,
    badge: "Prime Commercial",
    image: "/images/prop-commercial.png",
    summary:
      "Architectural boutique commercial flagship with curtain-wall frontage, landscaped plaza, and flexible studio floorplates.",
    description:
      "Positioned along a high-visibility boulevard, Meridian Glass Pavilion is suited for a flagship showroom, design studio, medical practice, or boutique office headquarters. Column-free spans and high ceilings allow effortless tenant customization.",
    amenities: [
      "High-Visibility Corner Frontage",
      "Column-Free Floorplate",
      "12 Dedicated Client Spaces",
      "ADA Accessible Entry",
      "Solar-Control Glass Facade",
      "Signage Rights Included"
    ]
  },
  {
    id: "rm-06",
    title: "Willow Creek Lake Retreat",
    status: "rent",
    statusLabel: "For Rent",
    type: "Villa",
    price: 3600,
    priceDisplay: "$3,600/mo",
    location: "Willow Creek Shore",
    beds: 3,
    baths: 3,
    sqft: 2650,
    yearBuilt: 2023,
    featured: false,
    badge: "Waterfront",
    image: "/images/prop-retreat.png",
    summary:
      "Architectural timber-and-glass lakefront villa with private cedar deck, fireplace lounge, and tranquil sunset water views.",
    description:
      "Escape daily noise without leaving city conveniences behind. Willow Creek Lake Retreat features soaring cedar-lined ceilings, panoramic lakeside glass walls, a stone hearth living area, and direct waterfront dock access available for long-term lease.",
    amenities: [
      "Direct Waterfront Deck",
      "Floor-to-Ceiling Lake Views",
      "Architectural Stone Hearth",
      "Private Kayak & Dock Access",
      "Furnished or Unfurnished Option",
      "Gated Driveway"
    ]
  }
];

async function ensureStore() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(PROPERTIES_FILE);
  } catch {
    await fs.writeFile(PROPERTIES_FILE, JSON.stringify(SEED_PROPERTIES, null, 2), "utf8");
  }
}

async function writeProperties(items) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(PROPERTIES_FILE, JSON.stringify(items, null, 2), "utf8");
}

export function formatPriceDisplay(price, status, customDisplay) {
  if (typeof customDisplay === "string" && customDisplay.trim()) {
    return customDisplay.trim();
  }
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(Math.max(0, Number(price) || 0));
  return status === "rent" ? `${formatted}/mo` : formatted;
}

function normalizeAmenities(input) {
  if (Array.isArray(input)) {
    return input.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof input === "string") {
    return input
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizePropertyInput(payload, existing = null) {
  const status = payload.status === "rent" ? "rent" : "sale";
  const price = Math.max(0, Number(payload.price) || 0);
  const title = String(payload.title || existing?.title || "").trim();
  const type = String(payload.type || existing?.type || "House").trim();
  const location = String(payload.location || existing?.location || "").trim();
  const description = String(payload.description || existing?.description || "").trim();
  const summaryInput = String(payload.summary || "").trim();
  const summary =
    summaryInput ||
    (description.length > 140 ? `${description.slice(0, 137)}...` : description);

  const image =
    String(payload.image || "").trim() ||
    existing?.image ||
    "/images/prop-villa.png";

  const amenities =
    payload.amenities !== undefined
      ? normalizeAmenities(payload.amenities)
      : existing?.amenities || [];

  return {
    id: existing?.id || `rm-${Date.now()}`,
    title,
    status,
    statusLabel: status === "rent" ? "For Rent" : "For Sale",
    type,
    price,
    priceDisplay: formatPriceDisplay(price, status, payload.priceDisplay),
    location,
    beds: Math.max(0, Number(payload.beds) || 0),
    baths: Math.max(0, Number(payload.baths) || 0),
    sqft: Math.max(0, Number(payload.sqft) || 0),
    yearBuilt: Number(payload.yearBuilt) || new Date().getFullYear(),
    featured: Boolean(payload.featured),
    badge:
      String(payload.badge || "").trim() ||
      (status === "rent" ? "New Lease" : "New Listing"),
    image,
    summary,
    description,
    amenities: amenities.length > 0 ? amenities : ["Verified by Minhaz"],
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

export async function getAllProperties() {
  await ensureStore();
  const raw = await fs.readFile(PROPERTIES_FILE, "utf8");
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

export async function getPropertyById(id) {
  const items = await getAllProperties();
  return items.find((item) => item.id === id) || null;
}

export async function createProperty(payload) {
  const items = await getAllProperties();
  const created = normalizePropertyInput(payload);
  items.unshift(created);
  await writeProperties(items);
  return created;
}

export async function updateProperty(id, payload) {
  const items = await getAllProperties();
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) {
    return null;
  }
  const updated = normalizePropertyInput(payload, items[index]);
  items[index] = updated;
  await writeProperties(items);
  return updated;
}

export async function deleteProperty(id) {
  const items = await getAllProperties();
  const next = items.filter((item) => item.id !== id);
  if (next.length === items.length) {
    return false;
  }
  await writeProperties(next);
  return true;
}
