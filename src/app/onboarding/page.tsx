"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Utensils, ShoppingBag, Briefcase, Factory, Globe,
  ShoppingCart, HardHat, HeartPulse, GraduationCap, Heart,
  HelpCircle, ChevronRight, ChevronLeft, Loader2,
} from "lucide-react";

type BusinessType =
  | "RESTAURANT" | "RETAIL" | "SERVICES" | "MANUFACTURING"
  | "IMPORT_EXPORT" | "ECOMMERCE" | "CONSTRUCTION" | "HEALTHCARE"
  | "EDUCATION" | "NONPROFIT" | "OTHER";

type LegalStructure =
  | "SOLE_PROPRIETORSHIP" | "PARTNERSHIP" | "LLC"
  | "S_CORP" | "C_CORP" | "NONPROFIT_CORP" | "OTHER";

const BIZ_TYPES: { value: BusinessType; label: string; icon: React.ElementType; desc: string }[] = [
  { value: "RESTAURANT",    label: "Restaurant / Food", icon: Utensils,      desc: "Dine-in, café, bakery, food truck, catering" },
  { value: "RETAIL",        label: "Retail",            icon: ShoppingBag,   desc: "Storefront, boutique, pharmacy, hardware" },
  { value: "SERVICES",      label: "Professional Services", icon: Briefcase, desc: "Consulting, agency, legal, finance, IT" },
  { value: "MANUFACTURING", label: "Manufacturing",     icon: Factory,       desc: "Production, assembly, processing, fabrication" },
  { value: "IMPORT_EXPORT", label: "Import / Export",   icon: Globe,         desc: "Trading, importing, exporting, distribution" },
  { value: "ECOMMERCE",     label: "E-commerce",        icon: ShoppingCart,  desc: "Online store, marketplace, dropshipping" },
  { value: "CONSTRUCTION",  label: "Construction",      icon: HardHat,       desc: "General contractor, trades, remodeling" },
  { value: "HEALTHCARE",    label: "Healthcare",        icon: HeartPulse,    desc: "Clinic, pharmacy, lab, therapy, dental" },
  { value: "EDUCATION",     label: "Education",         icon: GraduationCap, desc: "School, tutoring, training, childcare" },
  { value: "NONPROFIT",     label: "Nonprofit",         icon: Heart,         desc: "501(c)(3), charity, foundation, association" },
  { value: "OTHER",         label: "Other",             icon: HelpCircle,    desc: "Something not listed above" },
];

const LEGAL_STRUCTURES: { value: LegalStructure; label: string; desc: string }[] = [
  { value: "SOLE_PROPRIETORSHIP", label: "Sole Proprietorship", desc: "One owner, no separate entity filing required" },
  { value: "PARTNERSHIP",         label: "Partnership",         desc: "Two or more owners, general or limited" },
  { value: "LLC",                 label: "LLC",                 desc: "Limited Liability Company — most common choice" },
  { value: "S_CORP",              label: "S Corporation",       desc: "Pass-through taxation, up to 100 shareholders" },
  { value: "C_CORP",              label: "C Corporation",       desc: "Separate tax entity, unlimited shareholders" },
  { value: "NONPROFIT_CORP",      label: "Nonprofit Corporation", desc: "Mission-driven, eligible for 501(c)(3)" },
];

const US_STATES = [
  { abbr: "AL", name: "Alabama" },       { abbr: "AK", name: "Alaska" },
  { abbr: "AZ", name: "Arizona" },       { abbr: "AR", name: "Arkansas" },
  { abbr: "CA", name: "California" },    { abbr: "CO", name: "Colorado" },
  { abbr: "CT", name: "Connecticut" },   { abbr: "DE", name: "Delaware" },
  { abbr: "FL", name: "Florida" },       { abbr: "GA", name: "Georgia" },
  { abbr: "HI", name: "Hawaii" },        { abbr: "ID", name: "Idaho" },
  { abbr: "IL", name: "Illinois" },      { abbr: "IN", name: "Indiana" },
  { abbr: "IA", name: "Iowa" },          { abbr: "KS", name: "Kansas" },
  { abbr: "KY", name: "Kentucky" },      { abbr: "LA", name: "Louisiana" },
  { abbr: "ME", name: "Maine" },         { abbr: "MD", name: "Maryland" },
  { abbr: "MA", name: "Massachusetts" }, { abbr: "MI", name: "Michigan" },
  { abbr: "MN", name: "Minnesota" },     { abbr: "MS", name: "Mississippi" },
  { abbr: "MO", name: "Missouri" },      { abbr: "MT", name: "Montana" },
  { abbr: "NE", name: "Nebraska" },      { abbr: "NV", name: "Nevada" },
  { abbr: "NH", name: "New Hampshire" }, { abbr: "NJ", name: "New Jersey" },
  { abbr: "NM", name: "New Mexico" },    { abbr: "NY", name: "New York" },
  { abbr: "NC", name: "North Carolina" },{ abbr: "ND", name: "North Dakota" },
  { abbr: "OH", name: "Ohio" },          { abbr: "OK", name: "Oklahoma" },
  { abbr: "OR", name: "Oregon" },        { abbr: "PA", name: "Pennsylvania" },
  { abbr: "RI", name: "Rhode Island" },  { abbr: "SC", name: "South Carolina" },
  { abbr: "SD", name: "South Dakota" },  { abbr: "TN", name: "Tennessee" },
  { abbr: "TX", name: "Texas" },         { abbr: "UT", name: "Utah" },
  { abbr: "VT", name: "Vermont" },       { abbr: "VA", name: "Virginia" },
  { abbr: "WA", name: "Washington" },    { abbr: "WV", name: "West Virginia" },
  { abbr: "WI", name: "Wisconsin" },     { abbr: "WY", name: "Wyoming" },
  { abbr: "DC", name: "Washington D.C." },
];

const ACTIVITIES = [
  { value: "food_service",        label: "Preparing or serving food to the public" },
  { value: "food_manufacturing",  label: "Manufacturing or packaging food products" },
  { value: "alcohol",             label: "Selling or serving alcoholic beverages" },
  { value: "online_sales",        label: "Selling products or services online" },
  { value: "employees",           label: "Employing one or more people (W-2)" },
  { value: "import",              label: "Importing goods into the United States" },
  { value: "export",              label: "Exporting goods from the United States" },
  { value: "construction",        label: "Performing construction or renovation work" },
  { value: "licensed_profession", label: "Practicing a licensed profession (law, medicine, accounting, etc.)" },
  { value: "controlled_substances", label: "Handling prescription drugs or controlled substances" },
  { value: "hazardous_materials", label: "Handling hazardous materials or chemicals" },
  { value: "home_based",          label: "Operating from a residential address" },
  { value: "fundraising",         label: "Soliciting donations from the public" },
  { value: "dba",                 label: "Operating under a trade name different from legal name" },
  { value: "signage",             label: "Installing exterior business signage" },
];

type Step = 1 | 2 | 3 | 4;

interface FormData {
  businessName: string;
  businessType: BusinessType | "";
  legalStructure: LegalStructure | "";
  city: string;
  state: string;
  county: string;
  employeeCount: number;
  activities: string[];
}

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep]       = useState<Step>(1);
  const [form, setForm]       = useState<FormData>({
    businessName: "", businessType: "", legalStructure: "",
    city: "", state: "", county: "", employeeCount: 1, activities: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  function toggle(val: string) {
    setForm((f) => ({
      ...f,
      activities: f.activities.includes(val)
        ? f.activities.filter((a) => a !== val)
        : [...f.activities, val],
    }));
  }

  function canNext() {
    if (step === 1) return form.businessName.trim().length > 0 && form.businessType !== "" && form.legalStructure !== "";
    if (step === 2) return form.city.trim().length > 0 && form.state !== "";
    return true;
  }

  async function submit() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/business-profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name:           form.businessName,
          businessType:   form.businessType,
          legalStructure: form.legalStructure,
          city:           form.city,
          state:          form.state,
          county:         form.county || undefined,
          employeeCount:  form.employeeCount,
          activities:     form.activities,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to create profile.");
      const { profile } = await res.json();
      router.push(`/dashboard/${profile.id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setLoading(false);
    }
  }

  const STEP_LABELS = ["Business", "Location", "Team size", "Activities"];
  const pct = ((step - 1) / (STEP_LABELS.length - 1)) * 100;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "2.5rem 1.25rem 5rem",
        backgroundImage: "radial-gradient(ellipse 60% 40% at 50% 10%, rgba(192,138,80,0.05) 0%, transparent 70%)",
      }}
    >
      {/* Logo */}
      <div style={{
        display: "flex", alignItems: "center", gap: "0.5625rem",
        marginBottom: "2.5rem", alignSelf: "flex-start",
        maxWidth: 720, width: "100%",
      }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
        <span style={{ fontWeight: 800, fontSize: "1.0625rem", letterSpacing: "-0.025em" }}>Legitize</span>
      </div>

      {/* Progress */}
      <div style={{ width: "100%", maxWidth: 720, marginBottom: "2rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.75rem" }}>
          {STEP_LABELS.map((l, i) => (
            <div key={l} style={{
              fontSize: "0.6875rem", fontWeight: 600,
              color: step > i + 1 ? "var(--green)" : step === i + 1 ? "var(--accent)" : "var(--text-3)",
              transition: "color 0.25s",
              fontFamily: "'DM Mono', monospace", letterSpacing: "0.06em", textTransform: "uppercase",
            }}>
              {step > i + 1 ? "✓ " : ""}{l}
            </div>
          ))}
        </div>
        <div style={{ height: 2, background: "var(--surface-2)", borderRadius: 2, overflow: "hidden", position: "relative" }}>
          <div style={{
            height: "100%", width: `${pct}%`,
            background: "linear-gradient(90deg, var(--accent) 0%, var(--accent-bright) 100%)",
            borderRadius: 2, transition: "width 0.5s var(--ease-spring)",
          }} />
        </div>
      </div>

      {/* Card */}
      <div
        className="anim-scale-in"
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "var(--r-lg)",
          padding: "2.5rem",
          width: "100%",
          maxWidth: 720,
          boxShadow: "0 24px 64px rgba(0,0,0,0.4)",
        }}
      >

        {/* ── Step 1: Business info ── */}
        {step === 1 && (
          <div>
            <h2 style={{ fontSize: "1.375rem", fontWeight: 800, letterSpacing: "-0.025em", marginBottom: "0.3125rem" }}>
              Tell us about your business
            </h2>
            <p style={{ color: "var(--text-2)", fontSize: "0.9375rem", marginBottom: "1.75rem" }}>
              This generates your personalised compliance checklist.
            </p>

            <div style={{ marginBottom: "1.5rem" }}>
              <label className="field-label" htmlFor="bname">Business name</label>
              <input
                id="bname" type="text" className="input"
                value={form.businessName}
                onChange={(e) => setForm((f) => ({ ...f, businessName: e.target.value }))}
                placeholder="e.g. Acme Coffee LLC"
                autoFocus
              />
            </div>

            <div style={{ marginBottom: "1.5rem" }}>
              <label className="field-label">Business type</label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: "0.5rem" }}>
                {BIZ_TYPES.map(({ value, label, icon: Icon, desc }) => {
                  const sel = form.businessType === value;
                  return (
                    <button
                      key={value} type="button"
                      onClick={() => setForm((f) => ({ ...f, businessType: value }))}
                      style={{
                        border: `1px solid ${sel ? "var(--accent-line)" : "var(--border)"}`,
                        background: sel ? "var(--accent-subtle)" : "var(--bg-3)",
                        borderRadius: "var(--r-sm)",
                        padding: "0.875rem 0.875rem",
                        cursor: "pointer", textAlign: "left",
                        transition: "border-color 0.15s, background 0.15s, transform 0.15s var(--ease-spring)",
                        transform: sel ? "translateY(-1px)" : "",
                        boxShadow: sel ? "0 0 0 1px var(--accent-line), 0 4px 14px var(--accent-glow)" : "",
                      }}
                    >
                      <Icon
                        size={17}
                        color={sel ? "var(--accent)" : "var(--text-3)"}
                        style={{ marginBottom: "0.4375rem" }}
                      />
                      <div style={{ fontWeight: 600, fontSize: "0.875rem", color: sel ? "var(--accent)" : "var(--text)", marginBottom: 2 }}>
                        {label}
                      </div>
                      <div style={{ fontSize: "0.6875rem", color: "var(--text-3)", lineHeight: 1.4 }}>{desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="field-label">Legal structure</label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "0.5rem" }}>
                {LEGAL_STRUCTURES.map(({ value, label, desc }) => {
                  const sel = form.legalStructure === value;
                  return (
                    <button
                      key={value} type="button"
                      onClick={() => setForm((f) => ({ ...f, legalStructure: value }))}
                      style={{
                        border: `1px solid ${sel ? "var(--accent-line)" : "var(--border)"}`,
                        background: sel ? "var(--accent-subtle)" : "var(--bg-3)",
                        borderRadius: "var(--r-sm)",
                        padding: "0.875rem 1rem",
                        cursor: "pointer", textAlign: "left",
                        transition: "border-color 0.15s, background 0.15s",
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: "0.875rem", color: sel ? "var(--accent)" : "var(--text)", marginBottom: 2 }}>
                        {label}
                      </div>
                      <div style={{ fontSize: "0.6875rem", color: "var(--text-3)", lineHeight: 1.4 }}>{desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── Step 2: Location ── */}
        {step === 2 && (
          <div>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 800, letterSpacing: "-0.02em", marginBottom: "0.3125rem" }}>
              Where is your business located?
            </h2>
            <p style={{ color: "var(--text-2)", fontSize: "0.9375rem", marginBottom: "1.75rem" }}>
              Licensing requirements vary by state, county, and city.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "1.125rem" }}>
              <div>
                <label className="field-label" htmlFor="state">State</label>
                <select
                  id="state" className="input"
                  value={form.state}
                  onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
                >
                  <option value="">Select state...</option>
                  {US_STATES.map((s) => (
                    <option key={s.abbr} value={s.abbr}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="city">City</label>
                <input
                  id="city" type="text" className="input"
                  value={form.city}
                  onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                  placeholder="e.g. Austin, Chicago, Miami"
                  autoFocus
                />
              </div>
              <div>
                <label className="field-label" htmlFor="county">
                  County <span style={{ color: "var(--text-3)", fontWeight: 400 }}>(optional — refines county-level permits)</span>
                </label>
                <input
                  id="county" type="text" className="input"
                  value={form.county}
                  onChange={(e) => setForm((f) => ({ ...f, county: e.target.value }))}
                  placeholder="e.g. Travis County"
                />
              </div>
            </div>
          </div>
        )}

        {/* ── Step 3: Team size ── */}
        {step === 3 && (
          <div>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 800, letterSpacing: "-0.02em", marginBottom: "0.3125rem" }}>
              How many employees?
            </h2>
            <p style={{ color: "var(--text-2)", fontSize: "0.9375rem", marginBottom: "1.75rem" }}>
              Workers' compensation, unemployment insurance, and several other requirements have employee thresholds.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.625rem" }}>
              {[
                { label: "Just me",   value: 1   },
                { label: "2 – 4",     value: 3   },
                { label: "5 – 10",    value: 7   },
                { label: "11 – 50",   value: 20  },
                { label: "51 – 250",  value: 100 },
                { label: "250+",      value: 251 },
              ].map(({ label, value }) => {
                const sel = form.employeeCount === value;
                return (
                  <button
                    key={label} type="button"
                    onClick={() => setForm((f) => ({ ...f, employeeCount: value }))}
                    style={{
                      border: `1px solid ${sel ? "var(--accent-line)" : "var(--border)"}`,
                      background: sel ? "var(--accent-subtle)" : "var(--bg-3)",
                      borderRadius: "var(--r-sm)",
                      padding: "1.125rem 1rem",
                      cursor: "pointer",
                      fontWeight: 700,
                      fontSize: "0.9375rem",
                      color: sel ? "var(--accent)" : "var(--text)",
                      transition: "border-color 0.15s, background 0.15s, color 0.15s",
                      boxShadow: sel ? "0 0 0 1px var(--accent-line)" : "",
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Step 4: Activities ── */}
        {step === 4 && (
          <div>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 800, letterSpacing: "-0.02em", marginBottom: "0.3125rem" }}>
              What does your business do?
            </h2>
            <p style={{ color: "var(--text-2)", fontSize: "0.9375rem", marginBottom: "1.75rem" }}>
              Select all that apply. This determines which specific federal and state licenses apply to you.
            </p>

            {error && (
              <div
                style={{
                  background: "var(--red-subtle)",
                  border: "1px solid var(--red-line)",
                  borderRadius: "var(--r-sm)",
                  padding: "0.75rem 1rem",
                  marginBottom: "1.125rem",
                  fontSize: "0.875rem",
                  color: "var(--red)",
                }}
              >
                {error}
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: "0.4375rem" }}>
              {ACTIVITIES.map(({ value, label }) => {
                const sel = form.activities.includes(value);
                return (
                  <label
                    key={value}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.75rem",
                      padding: "0.75rem 0.875rem",
                      border: `1px solid ${sel ? "var(--accent-line)" : "var(--border)"}`,
                      background: sel ? "var(--accent-subtle)" : "var(--bg-3)",
                      borderRadius: "var(--r-sm)",
                      cursor: "pointer",
                      transition: "border-color 0.13s, background 0.13s",
                    }}
                  >
                    <div
                      style={{
                        width: 16, height: 16,
                        borderRadius: 3,
                        border: `1.5px solid ${sel ? "var(--accent)" : "var(--border-2)"}`,
                        background: sel ? "var(--accent)" : "transparent",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        flexShrink: 0,
                        transition: "background 0.12s, border-color 0.12s",
                      }}
                    >
                      {sel && (
                        <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
                          <polyline points="2,6 5,9 10,3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </div>
                    <input
                      type="checkbox"
                      checked={sel}
                      onChange={() => toggle(value)}
                      style={{ display: "none" }}
                    />
                    <span style={{ fontSize: "0.9375rem", fontWeight: 500, color: sel ? "var(--text)" : "var(--text-2)" }}>
                      {label}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Navigation */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: "2rem",
            paddingTop: "1.375rem",
            borderTop: "1px solid var(--border)",
          }}
        >
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setStep((s) => Math.max(1, s - 1) as Step)}
            style={{ visibility: step === 1 ? "hidden" : "visible" }}
          >
            <ChevronLeft size={14} /> Back
          </button>

          {step < 4 ? (
            <button
              type="button"
              className="btn-primary"
              disabled={!canNext()}
              onClick={() => setStep((s) => (s + 1) as Step)}
            >
              Continue <ChevronRight size={14} />
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              disabled={loading}
              onClick={submit}
            >
              {loading ? (
                <><Loader2 size={14} className="animate-spin" /> Building checklist...</>
              ) : (
                <>Generate my checklist <ChevronRight size={14} /></>
              )}
            </button>
          )}
        </div>
      </div>

      <p style={{ marginTop: "1.375rem", color: "var(--text-3)", fontSize: "0.75rem", fontFamily: "'DM Mono', monospace", letterSpacing: "0.02em" }}>
        About 2 minutes &nbsp;·&nbsp; Documents encrypted &nbsp;·&nbsp; Not legal advice
      </p>
    </div>
  );
}
