"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Utensils, ShoppingBag, Briefcase, Factory, Globe,
  ShoppingCart, HardHat, HeartPulse, GraduationCap, Heart,
  HelpCircle, Loader2, ArrowRight, Building2,
} from "lucide-react";
import Link from "next/link";

type BusinessType =
  | "RESTAURANT" | "RETAIL" | "SERVICES" | "MANUFACTURING"
  | "IMPORT_EXPORT" | "ECOMMERCE" | "CONSTRUCTION" | "HEALTHCARE"
  | "EDUCATION" | "NONPROFIT" | "OTHER";

type LegalStructure =
  | "SOLE_PROPRIETORSHIP" | "PARTNERSHIP" | "LLC"
  | "S_CORP" | "C_CORP" | "NONPROFIT_CORP" | "OTHER";

const BIZ_TYPES: { value: BusinessType; label: string; icon: React.ElementType; desc: string }[] = [
  { value: "RESTAURANT",    label: "Restaurant / Food",    icon: Utensils,      desc: "Café, bakery, food truck, catering" },
  { value: "RETAIL",        label: "Retail",               icon: ShoppingBag,   desc: "Storefront, boutique, pharmacy" },
  { value: "SERVICES",      label: "Professional Services",icon: Briefcase,     desc: "Consulting, legal, finance, IT" },
  { value: "MANUFACTURING", label: "Manufacturing",        icon: Factory,       desc: "Production, assembly, processing" },
  { value: "IMPORT_EXPORT", label: "Import / Export",      icon: Globe,         desc: "Trading, importing, exporting" },
  { value: "ECOMMERCE",     label: "E-commerce",           icon: ShoppingCart,  desc: "Online store, marketplace" },
  { value: "CONSTRUCTION",  label: "Construction",         icon: HardHat,       desc: "Contractor, trades, remodeling" },
  { value: "HEALTHCARE",    label: "Healthcare",           icon: HeartPulse,    desc: "Clinic, pharmacy, therapy, dental" },
  { value: "EDUCATION",     label: "Education",            icon: GraduationCap, desc: "School, tutoring, childcare" },
  { value: "NONPROFIT",     label: "Nonprofit",            icon: Heart,         desc: "501(c)(3), charity, foundation" },
  { value: "OTHER",         label: "Other",                icon: HelpCircle,    desc: "Something not listed above" },
];

const STRUCTURES: { value: LegalStructure; label: string; desc: string }[] = [
  { value: "SOLE_PROPRIETORSHIP", label: "Sole Proprietorship", desc: "One owner, unincorporated" },
  { value: "PARTNERSHIP",         label: "Partnership",         desc: "Two or more co-owners" },
  { value: "LLC",                 label: "LLC",                 desc: "Limited Liability Company" },
  { value: "S_CORP",              label: "S-Corp",              desc: "Pass-through S Corporation" },
  { value: "C_CORP",              label: "C-Corp",              desc: "Standard C Corporation" },
  { value: "NONPROFIT_CORP",      label: "Nonprofit Corp",      desc: "Tax-exempt nonprofit" },
  { value: "OTHER",               label: "Other",               desc: "Not listed above" },
];

const ACTIVITIES = [
  { value: "food_service",   label: "Food service / preparation" },
  { value: "alcohol",        label: "Sells or serves alcohol" },
  { value: "retail_sales",   label: "Retail / in-person sales" },
  { value: "online_sales",   label: "Online / e-commerce sales" },
  { value: "healthcare",     label: "Medical / healthcare services" },
  { value: "childcare",      label: "Childcare / education services" },
  { value: "construction",   label: "Construction / contracting" },
  { value: "import_export",  label: "Import or export goods" },
  { value: "firearms",       label: "Firearms or ammunition" },
  { value: "transportation", label: "Transportation / logistics" },
  { value: "agriculture",    label: "Agriculture / farming" },
  { value: "real_estate",    label: "Real estate services" },
];

const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA",
  "HI","ID","IL","IN","IA","KS","KY","LA","ME","MD",
  "MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ",
  "NM","NY","NC","ND","OH","OK","OR","PA","RI","SC",
  "SD","TN","TX","UT","VT","VA","WA","WV","WI","WY",
  "DC",
];

export default function OnboardingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  const [businessName,    setBusinessName]    = useState("");
  const [businessType,    setBusinessType]    = useState<BusinessType | "">("");
  const [legalStructure,  setLegalStructure]  = useState<LegalStructure | "">("");
  const [state,           setState]           = useState("");
  const [city,            setCity]            = useState("");
  const [county,          setCounty]          = useState("");
  const [employeeCount,   setEmployeeCount]   = useState("1");
  const [activities,      setActivities]      = useState<string[]>([]);

  function toggleActivity(v: string) {
    setActivities((prev) => prev.includes(v) ? prev.filter((a) => a !== v) : [...prev, v]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!businessType)   { setError("Please select a business type.");   return; }
    if (!legalStructure) { setError("Please select a legal structure."); return; }
    if (!state)          { setError("Please select your state.");        return; }
    setError(""); setLoading(true);
    try {
      const res = await fetch("/api/business-profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: businessName || `My ${businessType.toLowerCase().replace("_"," ")} business`,
          businessType,
          legalStructure,
          state,
          city:          city   || state,
          county:        county || undefined,
          employeeCount: parseInt(employeeCount) || 1,
          activities,
        }),
      });
      if (!res.ok) { setError((await res.json()).error ?? "Failed to create profile."); setLoading(false); return; }
      const { profile } = await res.json();
      router.push(`/dashboard/${profile.id}`);
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-2)" }}>

      {/* ── NAV ─────────────────────────────────────────────── */}
      <nav style={{
        height: 54, background: "var(--bg)", borderBottom: "1px solid var(--border)",
        display: "flex", alignItems: "center", padding: "0 2rem", justifyContent: "space-between",
        position: "sticky", top: 0, zIndex: 50,
      }}>
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: "0.5rem", textDecoration: "none", color: "inherit" }}>
          <div style={{ width: 24, height: 24, borderRadius: 5, background: "var(--bg-dark)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <span style={{ fontWeight: 800, fontSize: "0.9375rem", letterSpacing: "-0.02em" }}>Legitize</span>
        </Link>
        <span style={{ fontSize: "0.8125rem", color: "var(--text-3)", fontFamily: "'DM Mono', monospace" }}>
          Setup · Step 1 of 1
        </span>
      </nav>

      {/* ── FORM ────────────────────────────────────────────── */}
      <div style={{ maxWidth: 820, margin: "0 auto", padding: "2.5rem 1.5rem 5rem" }}>

        <div className="anim-fade-up" style={{ marginBottom: "2.25rem" }}>
          <h1 style={{ fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.025em", marginBottom: "0.375rem" }}>
            Tell us about your business
          </h1>
          <p style={{ color: "var(--text-2)", fontSize: "0.9375rem" }}>
            Fill in the details below — we&apos;ll generate your complete compliance checklist instantly.
          </p>
        </div>

        {error && (
          <div className="anim-slide-d" style={{
            background: "var(--red-subtle)", border: "1px solid var(--red-line)",
            borderRadius: "var(--r-sm)", padding: "0.75rem 1rem",
            marginBottom: "1.5rem", fontSize: "0.875rem", color: "var(--red)",
            display: "flex", alignItems: "center", gap: "0.5rem",
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>

          {/* ── SECTION 1: Basics ─────────────────────────── */}
          <div className="anim-fade-up d-1" style={{
            background: "var(--surface)", border: "1px solid var(--border)",
            borderRadius: "var(--r-lg)", padding: "1.75rem", marginBottom: "1rem",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginBottom: "1.5rem" }}>
              <div style={{ width: 28, height: 28, borderRadius: "var(--r-sm)", background: "var(--bg-dark)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Building2 size={13} color="white" strokeWidth={2} />
              </div>
              <span style={{ fontWeight: 700, fontSize: "1rem", letterSpacing: "-0.015em" }}>Business basics</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div style={{ gridColumn: "1 / -1" }}>
                <label className="field-label" htmlFor="bname">Business name</label>
                <input id="bname" type="text" className="input"
                  value={businessName} onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Acme Coffee LLC" autoFocus />
              </div>

              <div>
                <label className="field-label" htmlFor="state">State *</label>
                <select id="state" className="input" value={state} onChange={(e) => setState(e.target.value)} required>
                  <option value="">Select state…</option>
                  {US_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div>
                <label className="field-label" htmlFor="city">City</label>
                <input id="city" type="text" className="input"
                  value={city} onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Austin" />
              </div>

              <div>
                <label className="field-label" htmlFor="county">County <span style={{ color: "var(--text-3)", fontWeight: 400 }}>(optional)</span></label>
                <input id="county" type="text" className="input"
                  value={county} onChange={(e) => setCounty(e.target.value)}
                  placeholder="e.g. Travis County" />
              </div>

              <div>
                <label className="field-label" htmlFor="employees">Employees</label>
                <select id="employees" className="input" value={employeeCount} onChange={(e) => setEmployeeCount(e.target.value)}>
                  <option value="1">Just me (1)</option>
                  <option value="2">2–5</option>
                  <option value="6">6–20</option>
                  <option value="21">21–50</option>
                  <option value="51">51–200</option>
                  <option value="201">201+</option>
                </select>
              </div>
            </div>
          </div>

          {/* ── SECTION 2: Business type ──────────────────── */}
          <div className="anim-fade-up d-2" style={{
            background: "var(--surface)", border: "1px solid var(--border)",
            borderRadius: "var(--r-lg)", padding: "1.75rem", marginBottom: "1rem",
          }}>
            <div style={{ marginBottom: "1.25rem" }}>
              <div style={{ fontWeight: 700, fontSize: "1rem", letterSpacing: "-0.015em", marginBottom: "0.25rem" }}>
                Business type *
              </div>
              <div style={{ fontSize: "0.875rem", color: "var(--text-2)" }}>
                What does your business primarily do?
              </div>
            </div>

            <div className="biztype-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.5rem" }}>
              {BIZ_TYPES.map(({ value, label, icon: Icon, desc }) => {
                const sel = businessType === value;
                return (
                  <button key={value} type="button"
                    onClick={() => setBusinessType(value)}
                    style={{
                      padding: "0.875rem",
                      background: sel ? "var(--accent-subtle)" : "var(--bg-2)",
                      border: `1px solid ${sel ? "var(--accent)" : "var(--border)"}`,
                      borderRadius: "var(--r-sm)",
                      cursor: "pointer", textAlign: "left",
                      transition: "all 0.15s var(--ease-out)",
                      transform: sel ? "translateY(-1px)" : "none",
                      boxShadow: sel ? "0 0 0 1px var(--accent), 0 4px 12px var(--accent-glow)" : "none",
                    }}
                    onMouseEnter={(e) => { if (!sel) { const b = e.currentTarget as HTMLButtonElement; b.style.borderColor = "var(--border-2)"; b.style.background = "var(--bg-3)"; } }}
                    onMouseLeave={(e) => { if (!sel) { const b = e.currentTarget as HTMLButtonElement; b.style.borderColor = "var(--border)"; b.style.background = "var(--bg-2)"; } }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.3125rem" }}>
                      <Icon size={14} color={sel ? "var(--accent)" : "var(--text-3)"} strokeWidth={2} />
                      <span style={{ fontWeight: 600, fontSize: "0.8125rem", color: sel ? "var(--accent)" : "var(--text)", letterSpacing: "-0.01em" }}>{label}</span>
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-3)", lineHeight: 1.4 }}>{desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── SECTION 3: Legal structure ────────────────── */}
          <div className="anim-fade-up d-3" style={{
            background: "var(--surface)", border: "1px solid var(--border)",
            borderRadius: "var(--r-lg)", padding: "1.75rem", marginBottom: "1rem",
          }}>
            <div style={{ marginBottom: "1.25rem" }}>
              <div style={{ fontWeight: 700, fontSize: "1rem", letterSpacing: "-0.015em", marginBottom: "0.25rem" }}>
                Legal structure *
              </div>
              <div style={{ fontSize: "0.875rem", color: "var(--text-2)" }}>
                How is your business legally organized?
              </div>
            </div>

            <div className="structure-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: "0.5rem" }}>
              {STRUCTURES.map(({ value, label, desc }) => {
                const sel = legalStructure === value;
                return (
                  <button key={value} type="button"
                    onClick={() => setLegalStructure(value)}
                    style={{
                      padding: "0.875rem 1rem",
                      background: sel ? "var(--accent-subtle)" : "var(--bg-2)",
                      border: `1px solid ${sel ? "var(--accent)" : "var(--border)"}`,
                      borderRadius: "var(--r-sm)",
                      cursor: "pointer", textAlign: "left",
                      transition: "all 0.15s var(--ease-out)",
                      transform: sel ? "translateY(-1px)" : "none",
                      boxShadow: sel ? "0 0 0 1px var(--accent), 0 4px 12px var(--accent-glow)" : "none",
                    }}
                    onMouseEnter={(e) => { if (!sel) { const b = e.currentTarget as HTMLButtonElement; b.style.borderColor = "var(--border-2)"; b.style.background = "var(--bg-3)"; } }}
                    onMouseLeave={(e) => { if (!sel) { const b = e.currentTarget as HTMLButtonElement; b.style.borderColor = "var(--border)"; b.style.background = "var(--bg-2)"; } }}
                  >
                    <div style={{ fontWeight: 600, fontSize: "0.875rem", color: sel ? "var(--accent)" : "var(--text)", marginBottom: "0.1875rem", letterSpacing: "-0.01em" }}>{label}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-3)" }}>{desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── SECTION 4: Activities ─────────────────────── */}
          <div className="anim-fade-up d-4" style={{
            background: "var(--surface)", border: "1px solid var(--border)",
            borderRadius: "var(--r-lg)", padding: "1.75rem", marginBottom: "2rem",
          }}>
            <div style={{ marginBottom: "1.25rem" }}>
              <div style={{ fontWeight: 700, fontSize: "1rem", letterSpacing: "-0.015em", marginBottom: "0.25rem" }}>
                Business activities <span style={{ color: "var(--text-3)", fontSize: "0.875rem", fontWeight: 400 }}>(select all that apply)</span>
              </div>
              <div style={{ fontSize: "0.875rem", color: "var(--text-2)" }}>
                Activities determine which additional licenses apply.
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "0.4375rem" }}>
              {ACTIVITIES.map(({ value, label }) => {
                const checked = activities.includes(value);
                return (
                  <div key={value}
                    onClick={() => toggleActivity(value)}
                    className={`activity-row${checked ? " checked" : ""}`}
                  >
                    <div className={`check-box${checked ? " checked" : ""}`}>
                      {checked && (
                        <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
                          <polyline points="2,6 5,9 10,3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </div>
                    <span style={{ fontSize: "0.875rem", fontWeight: checked ? 600 : 400, color: checked ? "var(--accent)" : "var(--text)", lineHeight: 1.4 }}>
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── SUBMIT ────────────────────────────────────── */}
          <div className="anim-fade-up d-5" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
            <p style={{ fontSize: "0.8125rem", color: "var(--text-3)", fontFamily: "'DM Mono', monospace" }}>
              * Required fields · Not legal advice
            </p>
            <button type="submit" className="btn-accent" disabled={loading}
              style={{ fontSize: "1rem", padding: "0.8125rem 2rem" }}>
              {loading
                ? <><Loader2 size={15} className="animate-spin" /> Generating checklist…</>
                : <>Generate my checklist <ArrowRight size={15} /></>}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
