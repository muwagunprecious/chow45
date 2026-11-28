"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import "./marketing.css";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "";

interface FaqItem {
  q: string;
  a: string;
}

const FAQS: FaqItem[] = [
  {
    q: "Where does Chow45 deliver?",
    a: "Chow45 is actively operating across OOU Sagamu Medical Campus (OSUTH, Clinical Hostels, Faculty of Clinical Sciences) and OGITECH Ibogun Campus (Student Village, College of Engineering), plus surrounding student residential lodges and hotspots.",
  },
  {
    q: "How long does delivery take?",
    a: "Most orders arrive within 15 to 25 minutes. Once your meal is prepared, our dedicated campus dispatch riders pick it up and deliver it straight to your hostel gate, hall room, or faculty block.",
  },
  {
    q: "Can I become a Chow45 vendor?",
    a: "Yes! If you run a cafeteria, kitchen, bakery, or student meal brand around campus, you can sign up on our Vendor Portal in under 5 minutes to receive instant digital orders, automated dispatch, and daily payouts.",
  },
  {
    q: "How do riders get paid?",
    a: "Chow45 riders earn competitive delivery fees for every completed dropoff plus 100% of customer tips. Earnings accumulate in your rider wallet and can be withdrawn directly to your Nigerian bank account anytime.",
  },
];

const DISHES = [
  {
    id: "jollof",
    tag: "CAMPUS CLASSIC",
    title: "Jollof Rice & Turkey",
    price: "₦1,800",
    image: "/marketing/dish_jollof_crisp.jpg",
    cardBg: "#FEF08A",
    borderColor: "#FDE047",
    badgeBg: "#FEF9C3",
    badgeText: "#854D0E",
  },
  {
    id: "egusi",
    tag: "LOCAL FAVORITE",
    title: "Egusi & Semovita",
    price: "₦1,400",
    image: "/marketing/dish_egusi_crisp.jpg",
    cardBg: "#DCFCE7",
    borderColor: "#86EFAC",
    badgeBg: "#F0FDF4",
    badgeText: "#166534",
  },
  {
    id: "ofada",
    tag: "HOT & SPICY",
    title: "Ofada rice & Sauce",
    price: "₦1,500",
    image: "/marketing/dish_ofada_crisp.jpg",
    cardBg: "#F3E8FF",
    borderColor: "#D8B4FE",
    badgeBg: "#FAF5FF",
    badgeText: "#6B21A8",
  },
  {
    id: "fried_rice",
    tag: "AFTER-CLASS FUEL",
    title: "Fried Rice & Chicken",
    price: "₦1,900",
    image: "/marketing/dish_fried_rice_crisp.jpg",
    cardBg: "#FFEDD5",
    borderColor: "#FDBA74",
    badgeBg: "#FFF7ED",
    badgeText: "#9A3412",
  },
];

function useReveal() {
  const ref = useRef<HTMLDivElement | HTMLElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return ref;
}

function Reveal({
  children,
  delay = false,
  className = "",
}: {
  children: React.ReactNode;
  delay?: boolean;
  className?: string;
}) {
  const ref = useReveal();
  return (
    <div
      ref={ref as React.RefObject<HTMLDivElement>}
      className={`reveal ${delay ? "delay-100" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

export default function MarketingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [addressInput, setAddressInput] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Campus modal prompt state
  const [campusPromptOpen, setCampusPromptOpen] = useState(false);
  const [campusStep, setCampusStep] = useState<1 | 2>(1);
  const [chosenCampus, setChosenCampus] = useState<"sagamu" | "ibogun">("sagamu");
  const [campusAddress, setCampusAddress] = useState("");
  const [campusError, setCampusError] = useState("");
  const [detectingGps, setDetectingGps] = useState(false);
  const [detectedGps, setDetectedGps] = useState<{ lat: number; lng: number; street: string; fullAddress: string } | null>(null);
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [autocompleteSuggestions, setAutocompleteSuggestions] = useState<Array<{ text: string; sub: string; placeId?: string; lat?: number; lng?: number; isCampus?: boolean }>>([]);
  const [autocompleteOpen, setAutocompleteOpen] = useState(false);
  const [isSearchingAutocomplete, setIsSearchingAutocomplete] = useState(false);
  const autocompleteTimerRef = useRef<NodeJS.Timeout | null>(null);

  const CAMPUS_LANDMARKS: Record<"sagamu" | "ibogun", Array<{ name: string; sub: string; lat: number; lng: number }>> = {
    sagamu: [
      { name: "Clinical Hostel", sub: "OOU Medical Campus, Sagamu", lat: 6.8420, lng: 3.6480 },
      { name: "OSUTH Main Gate", sub: "OOU Teaching Hospital, Hospital Rd", lat: 6.8400, lng: 3.6500 },
      { name: "Hospital Road", sub: "Sagamu, Ogun State", lat: 6.8390, lng: 3.6520 },
      { name: "OOU Medical Campus", sub: "Faculty of Clinical Sciences", lat: 6.8410, lng: 3.6510 },
      { name: "Ewusi Street", sub: "Makun, Sagamu", lat: 6.8450, lng: 3.6470 },
      { name: "Sabo Market", sub: "Sabo, Sagamu", lat: 6.8350, lng: 3.6550 },
      { name: "GRA Sagamu", sub: "Government Reserved Area, Sagamu", lat: 6.8480, lng: 3.6420 },
    ],
    ibogun: [
      { name: "OGITECH Main Gate", sub: "Ogun State Institute of Technology, Ibogun", lat: 6.7210, lng: 3.3910 },
      { name: "Student Village", sub: "Student Village Hostels, Ibogun", lat: 6.7230, lng: 3.3890 },
      { name: "OOU Ibogun Campus Gate", sub: "College of Engineering & Tech, Ibogun", lat: 6.7220, lng: 3.3900 },
      { name: "Campus Hostels", sub: "Ibogun Campus Residential Lodges", lat: 6.7200, lng: 3.3920 },
      { name: "Ibogun Market Road", sub: "Ibogun Town, Ogun State", lat: 6.7190, lng: 3.3940 },
    ],
  };

  // If a vendor visits chow45.app, automatically redirect directly to the vendor dashboard
  useEffect(() => {
    try {
      const raw = localStorage.getItem("chow45_auth_session_v1") || localStorage.getItem("chow45_user");
      if (raw) {
        const sess = JSON.parse(raw);
        const role = String(sess?.user?.role || sess?.role || "").toLowerCase();
        if (role === "vendor") {
          window.location.replace("/vendor");
          return;
        }
      }
    } catch {}

    fetch("/api/auth/get-session", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.user) {
          const role = String(data.role || data.user.role || "").toLowerCase();
          if (role === "vendor") {
            window.location.replace("/vendor");
          }
        }
      })
      .catch(() => {});
  }, []);

  const handleSelectCampus = (campus: "sagamu" | "ibogun") => {
    setChosenCampus(campus);
    setCampusError("");
    setDetectedGps(null);
    setAutocompleteOpen(false);
    setCampusStep(2);
  };

  const handleDetectGps = () => {
    setCampusError("");
    if (!navigator.geolocation) {
      setCampusError("Geolocation is not supported by your browser. Please type your hostel address below.");
      return;
    }

    setDetectingGps(true);

    const onCoordsSuccess = async (lat: number, lng: number) => {
      try {
        const res = await fetch(`/api/geocode/reverse?lat=${lat}&lng=${lng}`);
        if (res.ok) {
          const data = await res.json();
          const campusName = chosenCampus === "ibogun" ? "Ibogun" : "Sagamu";
          const street = data.street || (data.address ? data.address.split(",")[0] : `Detected Location (${campusName})`);
          const fullAddress = data.address || `${street}, ${campusName}, Ogun State`;
          setDetectedGps({ lat, lng, street, fullAddress });
          setSelectedCoords({ lat, lng });
        } else {
          throw new Error("Reverse geocoding failed");
        }
      } catch {
        const campusName = chosenCampus === "ibogun" ? "Ibogun" : "Sagamu";
        const fallbackStreet = `My Location (${campusName})`;
        setDetectedGps({ lat, lng, street: fallbackStreet, fullAddress: `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}` });
        setSelectedCoords({ lat, lng });
      } finally {
        setDetectingGps(false);
      }
    };

    const onGeoError = (err: GeolocationPositionError) => {
      setDetectingGps(false);
      let msg = "Could not access location. Please type your hostel or address below.";
      if (err.code === 1) {
        msg = "Location access was denied by your browser. Please allow location in your address bar, or type your hostel below.";
      } else if (err.code === 2) {
        msg = "GPS signal unavailable on your device. Please type your hostel or street name below.";
      } else if (err.code === 3) {
        msg = "Location request timed out. Please enter your hostel or street name below.";
      }
      setCampusError(msg);
    };

    navigator.geolocation.getCurrentPosition(
      (pos) => onCoordsSuccess(pos.coords.latitude, pos.coords.longitude),
      () => {
        navigator.geolocation.getCurrentPosition(
          (pos) => onCoordsSuccess(pos.coords.latitude, pos.coords.longitude),
          onGeoError,
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
        );
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 10000 }
    );
  };

  const handleConfirmDetectedGps = () => {
    if (!detectedGps) return;
    const finalStreet = detectedGps.street;
    setCampusAddress(finalStreet);
    handleFinalCampusSubmit(finalStreet, detectedGps.lat, detectedGps.lng);
  };

  const handleRejectDetectedGps = () => {
    if (detectedGps) {
      setCampusAddress(detectedGps.street);
    }
    setDetectedGps(null);
  };

  const handleAddressInputChange = (val: string) => {
    setCampusAddress(val);
    setCampusError("");
    if (val.trim().length < 2) {
      setAutocompleteSuggestions([]);
      setAutocompleteOpen(false);
      return;
    }

    if (autocompleteTimerRef.current) clearTimeout(autocompleteTimerRef.current);
    setIsSearchingAutocomplete(true);

    autocompleteTimerRef.current = setTimeout(async () => {
      try {
        const query = val.trim();
        const campusKey = chosenCampus;
        const campusBias = campusKey === "ibogun" ? "6.7200,3.3900" : "6.8400,3.6500";

        const landmarks = (CAMPUS_LANDMARKS[campusKey] || []).filter(
          (l) =>
            l.name.toLowerCase().includes(query.toLowerCase()) ||
            l.sub.toLowerCase().includes(query.toLowerCase())
        );

        const localSuggestions = landmarks.map((l) => ({
          text: l.name,
          sub: l.sub,
          lat: l.lat,
          lng: l.lng,
          isCampus: true,
        }));

        const res = await fetch(
          `/api/geocode/autocomplete?q=${encodeURIComponent(query)}&location=${campusBias}`
        );
        let apiSuggestions: any[] = [];
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.suggestions)) {
            apiSuggestions = data.suggestions.map((s: any) => ({
              text: s.text || s.description || s.main_text || query,
              sub: s.sub || s.secondary_text || (campusKey === "ibogun" ? "Ibogun, Ogun State" : "Sagamu, Ogun State"),
              placeId: s.placeId || s.place_id,
            }));
          }
        }

        const combined = [...localSuggestions, ...apiSuggestions].slice(0, 6);
        setAutocompleteSuggestions(combined);
        setAutocompleteOpen(combined.length > 0);
      } catch {
        setAutocompleteOpen(false);
      } finally {
        setIsSearchingAutocomplete(false);
      }
    }, 280);
  };

  const handleSelectSuggestion = async (sug: {
    text: string;
    sub: string;
    placeId?: string;
    lat?: number;
    lng?: number;
    isCampus?: boolean;
  }) => {
    setCampusAddress(sug.text);
    setAutocompleteOpen(false);

    if (sug.lat && sug.lng) {
      setSelectedCoords({ lat: sug.lat, lng: sug.lng });
      return;
    }

    if (sug.placeId) {
      try {
        const res = await fetch(`/api/geocode/place-details?placeId=${encodeURIComponent(sug.placeId)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.lat && data.lng) {
            setSelectedCoords({ lat: data.lat, lng: data.lng });
          }
        }
      } catch {}
    }
  };

  const handleFinalCampusSubmit = (addr: string, latOverride?: number, lngOverride?: number) => {
    const campus = chosenCampus;
    const campusName = campus === "ibogun" ? "Ibogun" : "Sagamu";
    const lat = latOverride ?? (selectedCoords?.lat || (campus === "ibogun" ? 6.7200 : 6.8400));
    const lng = lngOverride ?? (selectedCoords?.lng || (campus === "ibogun" ? 3.3900 : 3.6500));

    localStorage.setItem("chow45_selected_campus", campus);

    const locObj = {
      latitude: lat,
      longitude: lng,
      accuracy: null,
      timestamp: Date.now(),
      address: addr.trim(),
      locality: campusName,
      lga: campus === "ibogun" ? "Ewekoro/Ifo" : "Sagamu",
      state: "Ogun",
      country: "Nigeria",
      placeId: null,
      formattedAddress: `${addr.trim()}, ${campusName}, Ogun State`,
      label: "Campus",
      deliveryInstructions: "",
    };

    try {
      const raw = localStorage.getItem("chow45_marketplace_state_v2");
      const st = raw ? JSON.parse(raw) : {};
      st.selectedCampus = campus;
      st.selectedLocation = locObj;
      localStorage.setItem("chow45_marketplace_state_v2", JSON.stringify(st));
    } catch {}

    setCampusPromptOpen(false);
    window.location.href = "/app";
  };

  const handleCampusConfirm = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!campusAddress.trim()) {
      setCampusError("Please enter your hostel name or delivery address.");
      return;
    }
    handleFinalCampusSubmit(campusAddress);
  };

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const savedCampus = localStorage.getItem("chow45_selected_campus");
    if (!savedCampus) {
      if (addressInput.trim()) setCampusAddress(addressInput.trim());
      setCampusPromptOpen(true);
      return;
    }
    if (addressInput.trim()) {
      window.location.href = `/app?search=${encodeURIComponent(addressInput.trim())}`;
    } else {
      window.location.href = "/app";
    }
  };

  const triggerOrderNow = () => {
    const savedCampus = localStorage.getItem("chow45_selected_campus");
    if (!savedCampus) {
      setCampusPromptOpen(true);
    } else {
      window.location.href = "/app";
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-black flex flex-col font-sans selection:bg-[#00a205] selection:text-white">
      {/* =====================================================================
          1. NAVIGATION BAR (Clean, white/off-white, pill CTAs)
          ===================================================================== */}
      <header className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#EBEBEB] px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Chow45 Logo"
              className="h-8 w-8 object-contain rounded-md"
            />
            <span className="font-extrabold text-xl tracking-tight text-black">
              Chow<span className="text-[#00a205]">45</span>
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-8 text-[14px] font-medium text-[#4B5563]">
            <a href="#how-it-works" className="hover:text-black transition">
              How it works
            </a>
            <a href="#vendors" className="hover:text-black transition">
              For vendors
            </a>
            <Link href="/rider" className="hover:text-black transition">
              For riders
            </Link>
            <a href="#faq" className="hover:text-black transition">
              FAQ
            </a>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-4">
            <Link
              href="/app"
              className="text-[14px] font-medium text-[#111827] hover:text-[#00a205] transition"
            >
              Sign in
            </Link>
            <button
              onClick={triggerOrderNow}
              className="bg-black text-white text-[13px] sm:text-[14px] font-semibold px-5 py-2.5 rounded-full hover:bg-neutral-800 transition shadow-sm"
            >
              Order food now
            </button>
            {/* Mobile hamburger */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="md:hidden flex items-center justify-center p-2 rounded-full border border-[#E5E7EB] text-black"
              aria-label="Toggle navigation menu"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                {menuOpen ? (
                  <path d="M18 6L6 18M6 6l12 12" />
                ) : (
                  <path d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {menuOpen && (
          <div className="md:hidden border-t border-[#E5E7EB] mt-3 pt-4 pb-3 flex flex-col gap-3 px-2">
            <a
              href="#how-it-works"
              onClick={() => setMenuOpen(false)}
              className="text-sm font-medium text-[#374151] py-1"
            >
              How it works
            </a>
            <a
              href="#vendors"
              onClick={() => setMenuOpen(false)}
              className="text-sm font-medium text-[#374151] py-1"
            >
              For vendors
            </a>
            <Link
              href="/rider"
              onClick={() => setMenuOpen(false)}
              className="text-sm font-medium text-[#374151] py-1"
            >
              For riders
            </Link>
            <a
              href="#faq"
              onClick={() => setMenuOpen(false)}
              className="text-sm font-medium text-[#374151] py-1"
            >
              FAQ
            </a>
            <div className="pt-2 flex flex-col gap-2">
              <button
                onClick={() => {
                  setMenuOpen(false);
                  triggerOrderNow();
                }}
                className="w-full text-center bg-black text-white text-sm font-semibold py-3 rounded-full"
              >
                Order food now
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* =====================================================================
            2. HERO SECTION (Headline with curved green swoosh + Green graphic)
            ===================================================================== */}
        <section className="pt-10 pb-16 md:pt-16 md:pb-24 px-4 sm:px-8 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Column (Hero copy + Search input) */}
            <div className="lg:col-span-7 flex flex-col items-start text-left">
              {/* Location Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F3F4F6] border border-[#E5E7EB] text-xs font-semibold text-[#111827] mb-6">
                <span className="w-2 h-2 rounded-full bg-[#00a205] animate-pulse" />
                <span>Now live on Sagamu &amp; Ibogun campuses</span>
              </div>

              {/* Bold Main Headline: Hunger handled. */}
              <h1 className="text-[52px] sm:text-[68px] lg:text-[80px] font-extrabold text-[#111827] tracking-tight leading-[1.04] mb-5">
                Hunger <br />
                <span className="relative inline-block text-[#00a205]">
                  handled.
                  {/* Organic Green Underline Swoosh */}
                  <svg
                    className="absolute -bottom-3 left-0 w-full h-5 text-[#00a205] pointer-events-none overflow-visible"
                    viewBox="0 0 250 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M 5,14 Q 75,23 150,17 Q 210,12 235,13 Q 248,14 242,8 Q 235,1 222,8 Q 200,19 165,21"
                      stroke="currentColor"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </h1>

              {/* Sub-headline */}
              <p className="text-[17px] sm:text-[18px] text-[#4B5563] leading-[26px] max-w-xl mb-8 mt-2">
                Find trusted local meals, see the full cost, and follow your delivery from kitchen to hostel.
              </p>

              {/* Location Input Bar with "Find food" button */}
              <form
                onSubmit={handleSearchSubmit}
                className="w-full max-w-xl bg-white border border-[#D1D5DB] rounded-full p-2 pl-5 flex items-center gap-3 shadow-sm hover:border-[#9CA3AF] transition focus-within:border-black focus-within:ring-1 focus-within:ring-black mb-6"
              >
                <span className="text-[#00a205] flex-shrink-0">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                </span>
                <input
                  type="text"
                  value={addressInput}
                  onChange={(e) => setAddressInput(e.target.value)}
                  placeholder="Where are you on campus?"
                  className="flex-1 bg-transparent border-none outline-none text-[#111827] placeholder:text-[#9CA3AF] text-sm sm:text-base font-medium min-w-0"
                />
                <button
                  type="submit"
                  className="bg-black text-white px-6 sm:px-7 py-3 rounded-full text-sm sm:text-base font-semibold hover:bg-neutral-800 transition flex items-center gap-2 flex-shrink-0"
                >
                  <span>Find food</span>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </button>
              </form>

              {/* Micro Trust Strip */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-[#4B5563]">
                <span className="flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 text-[#00a205]" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M13 2L3 14h7v8l11-12h-8V2z" />
                  </svg>
                  <span>15–25m delivery</span>
                </span>
                <span className="text-[#D1D5DB]">•</span>
                <span className="flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 text-[#00a205]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  <span>Secure Paystack checkout</span>
                </span>
                <span className="text-[#D1D5DB]">•</span>
                <span className="flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 text-[#00a205]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span>Live GPS tracking</span>
                </span>
              </div>
            </div>

            {/* Right Column: Hero Food Showcase Image */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="relative w-full max-w-[460px] group">
                <div className="relative rounded-[28px] overflow-hidden shadow-2xl transition duration-500 hover:scale-[1.01] border border-neutral-200/80 bg-neutral-100">
                  <img
                    src="/marketing/hero_food_showcase.jpg"
                    alt="Delicious Nigerian Campus Food Feast on Chow45"
                    className="w-full h-auto object-cover rounded-[28px]"
                  />
                  {/* Floating Badges */}
                  <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-full shadow-lg border border-white/60 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#00a205] animate-pulse"></span>
                    <span className="text-[12px] font-extrabold text-[#111827]">Fast Campus Dispatch</span>
                  </div>
                  <div className="absolute bottom-4 right-4 bg-black/85 backdrop-blur-md px-3.5 py-1.5 rounded-full shadow-lg border border-white/10 flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5 text-amber-400 fill-amber-400" viewBox="0 0 24 24">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                    <span className="text-[12px] font-bold text-white">4.9 • Top Rated Meals</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            3. TICKER MARQUEE STRIP (Pure Black with Neon Green Bullets)
            ===================================================================== */}
        <section className="bg-[#0B0F0C] border-y border-[#1F2937] py-3.5 overflow-hidden">
          <div className="animate-marquee flex items-center gap-8 whitespace-nowrap text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white">
            <span className="flex items-center gap-8">
              <span>OSUTH SAGAMU CAMPUS</span>
              <span className="text-[#00e055]">•</span>
              <span>OGITECH IBOGUN CAMPUS</span>
              <span className="text-[#00e055]">•</span>
              <span>NO HIDDEN FEES</span>
              <span className="text-[#00e055]">•</span>
              <span>REAL-TIME TRACKING</span>
              <span className="text-[#00e055]">•</span>
              <span>TRUSTED LOCAL KITCHENS</span>
              <span className="text-[#00e055]">•</span>
              <span>FAST HOSTEL DISPATCH</span>
              <span className="text-[#00e055]">•</span>
            </span>
            {/* Duplicate for infinite seamless scroll */}
            <span className="flex items-center gap-8" aria-hidden="true">
              <span>OSUTH SAGAMU CAMPUS</span>
              <span className="text-[#00e055]">•</span>
              <span>OGITECH IBOGUN CAMPUS</span>
              <span className="text-[#00e055]">•</span>
              <span>NO HIDDEN FEES</span>
              <span className="text-[#00e055]">•</span>
              <span>REAL-TIME TRACKING</span>
              <span className="text-[#00e055]">•</span>
              <span>TRUSTED LOCAL KITCHENS</span>
              <span className="text-[#00e055]">•</span>
              <span>FAST HOSTEL DISPATCH</span>
              <span className="text-[#00e055]">•</span>
            </span>
          </div>
        </section>

        {/* =====================================================================
            4. HOW IT WORKS SECTION (Deep Black background, 3 Cards)
            ===================================================================== */}
        <section id="how-it-works" className="bg-[#0B0F0C] text-white py-20 px-4 sm:px-8">
          <div className="max-w-7xl mx-auto">
            {/* Top Green Tag */}
            <div className="text-[11px] font-bold tracking-widest uppercase text-[#00e055] mb-4">
              HOW CHOW45 WORKS
            </div>

            {/* Header Split: Left Title, Right Description */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start mb-12">
              <div className="md:col-span-7">
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-[1.1]">
                  From craving to <br />
                  eating. Fast.
                </h2>
              </div>
              <div className="md:col-span-5">
                <p className="text-sm sm:text-base text-[#9CA3AF] leading-relaxed">
                  No guesswork. No walking across campus under the hot sun. Just hot meals delivered straight to your hostel or faculty block.
                </p>
              </div>
            </div>

            {/* 3 Steps Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Card 01 */}
              <div className="bg-[#121714] border border-[#1E2621] rounded-2xl p-7 flex flex-col justify-between hover:border-[#00e055]/50 transition duration-300">
                <div className="flex items-center justify-between mb-8">
                  <span className="text-xs font-mono font-bold text-[#6B7280]">01</span>
                  <span className="text-[#6B7280]">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="7" y1="17" x2="17" y2="7" />
                      <polyline points="7 7 17 7 17 17" />
                    </svg>
                  </span>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white mb-2">Drop your pin</h3>
                  <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">
                    Select your exact hostel, hall, or faculty block so riders know where to meet you.
                  </p>
                </div>
              </div>

              {/* Card 02 */}
              <div className="bg-[#121714] border border-[#1E2621] rounded-2xl p-7 flex flex-col justify-between hover:border-[#00e055]/50 transition duration-300">
                <div className="flex items-center justify-between mb-8">
                  <span className="text-xs font-mono font-bold text-[#6B7280]">02</span>
                  <span className="text-[#6B7280]">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="7" y1="17" x2="17" y2="7" />
                      <polyline points="7 7 17 7 17 17" />
                    </svg>
                  </span>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white mb-2">Pick your plate</h3>
                  <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">
                    Explore verified local vendors, popular cafeteria meals, and customize your orders.
                  </p>
                </div>
              </div>

              {/* Card 03 */}
              <div className="bg-[#121714] border border-[#1E2621] rounded-2xl p-7 flex flex-col justify-between hover:border-[#00e055]/50 transition duration-300">
                <div className="flex items-center justify-between mb-8">
                  <span className="text-xs font-mono font-bold text-[#6B7280]">03</span>
                  <span className="text-[#6B7280]">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="7" y1="17" x2="17" y2="7" />
                      <polyline points="7 7 17 7 17 17" />
                    </svg>
                  </span>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white mb-2">Meet your rider</h3>
                  <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">
                    Track your rider live on campus map, provide your secure 4-digit PIN, and enjoy.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            5. CAMPUS CRAVINGS SECTION (4 Colorful Pastel Cards)
            ===================================================================== */}
        <section className="bg-[#F6F3EB] py-20 px-4 sm:px-8">
          <div className="max-w-7xl mx-auto">
            {/* Top Tag & Header */}
            <div className="text-[11px] font-bold tracking-wider uppercase text-[#6B7280] mb-2">
              POPULAR ON CAMPUS
            </div>
            <div className="flex items-center justify-between mb-10">
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#111827] tracking-tight">
                Campus cravings.
              </h2>
              <Link
                href="/app"
                className="text-xs sm:text-sm font-bold text-[#111827] hover:underline flex items-center gap-1.5"
              >
                <span>See all dishes</span>
                <span>→</span>
              </Link>
            </div>

            {/* 4 Dish Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {DISHES.map((dish) => (
                <div
                  key={dish.id}
                  onClick={triggerOrderNow}
                  className="craving-card cursor-pointer rounded-2xl overflow-hidden border bg-white flex flex-col justify-between"
                  style={{ borderColor: dish.borderColor }}
                >
                  {/* Dish Photo */}
                  <div className="w-full h-44 overflow-hidden bg-neutral-100">
                    <img
                      src={dish.image}
                      alt={dish.title}
                      className="w-full h-full object-cover transition duration-300 hover:scale-105"
                    />
                  </div>

                  {/* Colored Bottom Block */}
                  <div
                    className="p-4 sm:p-5 flex flex-col justify-between flex-1"
                    style={{ backgroundColor: dish.cardBg }}
                  >
                    <div>
                      {/* Dish Pill Tag */}
                      <span
                        className="inline-block text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full mb-2 tracking-wide"
                        style={{ backgroundColor: dish.badgeBg, color: dish.badgeText }}
                      >
                        {dish.tag}
                      </span>
                      {/* Dish Title */}
                      <h3 className="text-base font-extrabold text-[#111827] mb-3">
                        {dish.title}
                      </h3>
                    </div>

                    {/* Price & Action Circle */}
                    <div className="flex items-center justify-between pt-2">
                      <span className="font-extrabold text-sm text-[#111827]">
                        {dish.price}
                      </span>
                      <span className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center craving-arrow shadow-sm">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <line x1="5" y1="12" x2="19" y2="12" />
                          <polyline points="12 5 19 12 12 19" />
                        </svg>
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =====================================================================
            6. CAMPUS CULTURE SPLIT BANNER (Light Sage Card Container)
            ===================================================================== */}
        <section className="py-16 px-4 sm:px-8 max-w-7xl mx-auto">
          <div className="bg-[#E2ECE1] border border-[#CBDBC9] rounded-[28px] overflow-hidden p-6 sm:p-10 lg:p-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Left Column: Authentic Nigerian Soup Bowls Photo */}
              <div className="lg:col-span-6 relative">
                <div className="rounded-2xl overflow-hidden shadow-lg border border-[#CBDBC9] bg-white">
                  <img
                    src="/marketing/culture_soups_crisp.jpg"
                    alt="Authentic Nigerian Soups and Swallow on Chow45"
                    className="w-full h-auto object-cover rounded-2xl"
                  />
                </div>
                <div className="inline-flex items-center gap-2 mt-4 px-4 py-1.5 rounded-full bg-white/90 backdrop-blur-sm border border-[#CBDBC9] text-xs font-semibold text-[#166534] shadow-sm">
                  <svg className="w-4 h-4 text-[#166534]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
                    <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
                    <line x1="6" y1="1" x2="6" y2="4" />
                    <line x1="10" y1="1" x2="10" y2="4" />
                    <line x1="14" y1="1" x2="14" y2="4" />
                  </svg>
                  <span>Authentically Nigerian &amp; Campus-Made</span>
                </div>
              </div>

              {/* Right Column: Copy */}
              <div className="lg:col-span-6 flex flex-col items-start lg:pl-6">
                <div className="text-[11px] font-bold tracking-widest uppercase text-[#166534] mb-3">
                  BUILT BY AND FOR STUDENTS
                </div>
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#111827] tracking-tight leading-[1.1] mb-5">
                  Not just <br />
                  food. <br />
                  Campus <br />
                  culture.
                </h2>
                <p className="text-sm sm:text-base text-[#374151] leading-relaxed max-w-md">
                  Chow45 powers every campus craving from late-night revision hunger to midday fuel after heavy lectures. Verified local vendors, familiar flavors, and fast dispatch across Sagamu &amp; Ibogun.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            7. DUAL PARTNER BANNERS (50/50 Split: Food Vendors & Riders)
            ===================================================================== */}
        <section id="vendors" className="py-6 px-4 sm:px-8 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 rounded-[28px] overflow-hidden shadow-md">
            {/* Left Block: For Food Vendors (Solid Green) */}
            <div className="bg-[#008751] text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-between items-start">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-widest text-[#A7F3D0] mb-4">
                  FOR FOOD VENDORS
                </div>
                <h3 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight leading-snug mb-4">
                  Turn great food into daily growth.
                </h3>
                <p className="text-xs sm:text-sm text-[#E6F4EA] leading-relaxed max-w-md mb-8">
                  Expand your reach beyond your walk-in crowd. Receive orders instantly and let our rider fleet handle the logistics.
                </p>
              </div>
              <Link
                href="/vendor"
                className="bg-black text-white text-xs sm:text-sm font-bold px-6 py-3.5 rounded-full hover:bg-neutral-900 transition shadow-sm flex items-center gap-2"
              >
                <span>Open vendor store</span>
                <span>→</span>
              </Link>
            </div>

            {/* Right Block: For Dispatch Riders (Solid Warm Gold) */}
            <div className="bg-[#FBBF24] text-[#111827] p-8 sm:p-12 lg:p-14 flex flex-col justify-between items-start">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-widest text-[#78350F] mb-4">
                  FOR DISPATCH RIDERS
                </div>
                <h3 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#111827] tracking-tight leading-snug mb-4">
                  Your schedule. Your wheels. Your income.
                </h3>
                <p className="text-xs sm:text-sm text-[#78350F] leading-relaxed max-w-md mb-8">
                  Deliver food on campus when you want. Keep 100% of your tips, earn guaranteed delivery fees, and cash out quickly.
                </p>
              </div>
              <Link
                href="/rider"
                className="bg-black text-white text-xs sm:text-sm font-bold px-6 py-3.5 rounded-full hover:bg-neutral-900 transition shadow-sm flex items-center gap-2"
              >
                <span>Ride with us</span>
                <span>→</span>
              </Link>
            </div>
          </div>
        </section>

        {/* =====================================================================
            8. FAQ SECTION: Quick Answers.
            ===================================================================== */}
        <section id="faq" className="bg-[#F7F4EE] py-20 px-4 sm:px-8 mt-12">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Left Column: Heading & Contact info */}
              <div className="lg:col-span-5">
                <div className="text-[11px] font-bold tracking-widest uppercase text-[#6B7280] mb-2">
                  NEED TO KNOW
                </div>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#111827] tracking-tight leading-tight mb-5">
                  Quick <br />
                  Answers.
                </h2>
                <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                  Still have questions? Reach out to us at{" "}
                  <a
                    href="mailto:hello@chow45.app"
                    className="font-bold underline text-black hover:text-[#00a205]"
                  >
                    hello@chow45.app
                  </a>
                </p>
              </div>

              {/* Right Column: Accordion List */}
              <div className="lg:col-span-7 divide-y divide-[#E5E7EB] border-t border-b border-[#E5E7EB]">
                {FAQS.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  const numStr = String(idx + 1).padStart(2, "0");
                  return (
                    <div key={idx} className="py-5">
                      <button
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between text-left gap-4 group"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-mono font-bold text-[#9CA3AF]">
                            {numStr}
                          </span>
                          <span className="text-sm sm:text-base font-extrabold text-[#111827] group-hover:text-[#00a205] transition">
                            {faq.q}
                          </span>
                        </div>
                        <span className="text-lg font-bold text-[#6B7280] flex-shrink-0">
                          {isOpen ? "−" : "+"}
                        </span>
                      </button>
                      {isOpen && (
                        <p className="mt-3 text-xs sm:text-sm text-[#4B5563] leading-relaxed pl-7">
                          {faq.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            9. FINAL CTA: Ready to taste the difference?
            ===================================================================== */}
        <section className="bg-[#0B0F0C] text-white py-24 px-4 sm:px-8 relative overflow-hidden">
          {/* Subtle Ambient Glowing Gradients in Corners */}
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#00a205]/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-[#FBBF24]/15 rounded-full blur-3xl pointer-events-none" />

          {/* Large Watermark in Background */}
          <div
            className="absolute inset-0 flex items-center justify-center opacity-[0.03] select-none pointer-events-none text-[120px] sm:text-[180px] font-black tracking-tighter"
            aria-hidden="true"
          >
            Chow45.app
          </div>

          <div className="relative max-w-3xl mx-auto text-center flex flex-col items-center">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight mb-4">
              Ready to taste the <br />
              <span className="text-[#00E055]">difference?</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#9CA3AF] max-w-xl mb-8 leading-relaxed">
              Join thousands of students and campus staff enjoying seamless food ordering across Nigerian tertiary institutions.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                onClick={triggerOrderNow}
                className="bg-[#00a205] hover:bg-[#008751] text-white text-sm font-extrabold px-8 py-3.5 rounded-full transition shadow-lg"
              >
                Order food now
              </button>
              <Link
                href="/vendor"
                className="bg-white text-black hover:bg-neutral-100 text-sm font-extrabold px-8 py-3.5 rounded-full transition shadow-md"
              >
                Join as vendor
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* =====================================================================
          10. FOOTER
          ===================================================================== */}
      <footer className="bg-white border-t border-[#E5E7EB] py-12 px-4 sm:px-8 text-[#4B5563]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 mb-12">
          {/* Brand Info */}
          <div className="md:col-span-5 flex flex-col items-start">
            <Link href="/" className="flex items-center gap-2 mb-3">
              <img src="/logo.png" alt="Chow45" className="h-7 w-7 object-contain" />
              <span className="font-extrabold text-lg text-black">
                Chow<span className="text-[#00a205]">45</span>
              </span>
            </Link>
            <p className="text-xs sm:text-sm text-[#6B7280] leading-relaxed max-w-sm">
              Empowering campus food culture and swift hostel delivery across Nigeria.
            </p>
          </div>

          {/* Links Column 1: Explore */}
          <div className="md:col-span-2">
            <div className="text-xs font-bold uppercase tracking-wider text-black mb-3">
              Explore
            </div>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <button onClick={triggerOrderNow} className="hover:text-black transition">
                  Order Food
                </button>
              </li>
              <li>
                <Link href="/app" className="hover:text-black transition">
                  Campus Vendors
                </Link>
              </li>
              <li>
                <Link href="/app" className="hover:text-black transition">
                  Track Order
                </Link>
              </li>
            </ul>
          </div>

          {/* Links Column 2: Portals */}
          <div className="md:col-span-2">
            <div className="text-xs font-bold uppercase tracking-wider text-black mb-3">
              Portals
            </div>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <Link href="/vendor" className="hover:text-black transition">
                  Vendor Dashboard
                </Link>
              </li>
              <li>
                <Link href="/rider" className="hover:text-black transition">
                  Rider Hub
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-black transition">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Links Column 3: Campuses */}
          <div className="md:col-span-3">
            <div className="text-xs font-bold uppercase tracking-wider text-black mb-3">
              Campuses
            </div>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>Sagamu Campus (OSUTH)</li>
              <li>Ibogun Campus (OGITECH)</li>
              <li>
                <a href="mailto:hello@chow45.app" className="hover:text-black transition">
                  hello@chow45.app
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="max-w-7xl mx-auto pt-6 border-t border-[#E5E7EB] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9CA3AF]">
          <div>&copy; 2026 Chow45 Technologies Inc. All rights reserved.</div>
          <div className="flex items-center gap-6">
            <a href="#how-it-works" className="hover:text-black transition">
              How it works
            </a>
            <a href="#faq" className="hover:text-black transition">
              FAQ
            </a>
            <a href="mailto:hello@chow45.app" className="hover:text-black transition">
              Contact
            </a>
          </div>
        </div>
      </footer>

      {/* =====================================================================
          CAMPUS & ADDRESS SELECTION MODAL
          ===================================================================== */}
      {campusPromptOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="animate-modal-in w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl relative border border-[#E5E7EB]">
            {/* Close button */}
            <button
              onClick={() => setCampusPromptOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full text-[#9CA3AF] hover:text-black hover:bg-neutral-100 transition"
              aria-label="Close campus selector"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>

            {campusStep === 1 ? (
              <div>
                <div className="text-center mb-6">
                  <span className="inline-flex items-center justify-center p-3 bg-[#E8F5E9] rounded-2xl mb-3 text-[#00a205]">
                    <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                      <path d="M6 12v5c3 3 9 3 12 0v-5" />
                    </svg>
                  </span>
                  <h3 className="text-2xl font-extrabold text-[#111827]">
                    Select Your Campus
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4B5563] mt-1">
                    Choose your university campus to see available food vendors and instant dispatch pricing.
                  </p>
                </div>

                <div className="space-y-3">
                  <button
                    onClick={() => handleSelectCampus("sagamu")}
                    className="w-full p-4 rounded-2xl border-2 border-[#E5E7EB] hover:border-[#00a205] hover:bg-[#F0FDF4] transition flex items-center justify-between text-left group"
                  >
                    <div>
                      <div className="font-extrabold text-[#111827] group-hover:text-[#00a205] transition">
                        Sagamu Campus (OSUTH)
                      </div>
                      <div className="text-xs text-[#6B7280]">
                        Olabisi Onabanjo University Teaching Hospital, Sagamu
                      </div>
                    </div>
                    <span className="text-[#00a205] font-bold">→</span>
                  </button>

                  <button
                    onClick={() => handleSelectCampus("ibogun")}
                    className="w-full p-4 rounded-2xl border-2 border-[#E5E7EB] hover:border-[#00a205] hover:bg-[#F0FDF4] transition flex items-center justify-between text-left group"
                  >
                    <div>
                      <div className="font-extrabold text-[#111827] group-hover:text-[#00a205] transition">
                        Ibogun Campus (OGITECH / OOU)
                      </div>
                      <div className="text-xs text-[#6B7280]">
                        College of Engineering, Technology &amp; Student Village
                      </div>
                    </div>
                    <span className="text-[#00a205] font-bold">→</span>
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <button
                  onClick={() => setCampusStep(1)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B7280] hover:text-black mb-4"
                >
                  <span>←</span> Change Campus (
                  {chosenCampus === "ibogun" ? "Ibogun" : "Sagamu"})
                </button>

                <h3 className="text-xl font-extrabold text-[#111827] mb-1">
                  Where should we deliver?
                </h3>
                <p className="text-xs sm:text-sm text-[#4B5563] mb-5">
                  Enter your hostel, room number, or landmark.
                </p>

                {/* GPS quick detection */}
                <button
                  onClick={handleDetectGps}
                  disabled={detectingGps}
                  className="w-full mb-4 py-2.5 px-4 bg-[#F0FDF4] border border-[#86EFAC] rounded-xl text-xs font-bold text-[#166534] hover:bg-[#DCFCE7] transition flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4 text-[#166534]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span>{detectingGps ? "Detecting GPS location..." : "Use My Current GPS Location"}</span>
                </button>

                {detectedGps && (
                  <div className="mb-4 p-3 bg-[#ECFDF5] border border-[#6EE7B7] rounded-xl text-xs flex items-center justify-between">
                    <div>
                      <span className="font-bold text-[#065F46]">Detected: </span>
                      <span className="text-[#047857]">{detectedGps.street}</span>
                    </div>
                    <button
                      onClick={handleConfirmDetectedGps}
                      className="bg-[#059669] text-white px-3 py-1 rounded-lg font-bold"
                    >
                      Use
                    </button>
                  </div>
                )}

                {campusError && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-medium">
                    {campusError}
                  </div>
                )}

                {/* Form Input */}
                <form onSubmit={handleCampusConfirm} className="space-y-4">
                  <div className="relative">
                    <input
                      type="text"
                      value={campusAddress}
                      onChange={(e) => handleAddressInputChange(e.target.value)}
                      placeholder="e.g. Clinical Hostel Block A, Room 14"
                      className="w-full px-4 py-3 rounded-xl border border-[#D1D5DB] text-sm focus:outline-none focus:border-black focus:ring-1 focus:ring-black"
                    />

                    {/* Autocomplete dropdown */}
                    {autocompleteOpen && autocompleteSuggestions.length > 0 && (
                      <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-[#E5E7EB] rounded-xl shadow-xl z-50 max-h-48 overflow-y-auto divide-y divide-[#F3F4F6]">
                        {autocompleteSuggestions.map((sug, i) => (
                          <div
                            key={i}
                            onClick={() => handleSelectSuggestion(sug)}
                            className="p-2.5 hover:bg-[#F9FAFB] cursor-pointer text-xs"
                          >
                            <div className="font-bold text-[#111827]">{sug.text}</div>
                            <div className="text-[11px] text-[#6B7280]">{sug.sub}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#00a205] hover:bg-[#008751] text-white font-extrabold py-3.5 rounded-xl transition shadow-md text-sm"
                  >
                    Confirm &amp; Browse Food →
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
