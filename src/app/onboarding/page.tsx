"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/brand";
import { Icon, type IconName } from "@/components/icons";
import { Rosette } from "@/components/guilloche";
import { useToast } from "@/components/overlay";
import {
  ACTIVITIES,
  BUSINESS_TYPE_LABELS,
  LEGAL_STRUCTURE_LABELS,
  US_STATES,
  type BusinessType,
  type LegalStructure,
} from "@/lib/constants";

const TYPES: { value: BusinessType; icon: IconName; desc: string }[] = [
  { value: "RESTAURANT", icon: "utensils", desc: "Café, bakery, food truck, catering" },
  { value: "RETAIL", icon: "bag", desc: "Storefront, boutique, pharmacy" },
  { value: "SERVICES", icon: "briefcase", desc: "Consulting, legal, finance, IT" },
  { value: "MANUFACTURING", icon: "factory", desc: "Production, assembly, processing" },
  { value: "IMPORT_EXPORT", icon: "globe", desc: "Trading, importing, exporting" },
  { value: "ECOMMERCE", icon: "cart", desc: "Online store, marketplace seller" },
  { value: "CONSTRUCTION", icon: "hardhat", desc: "Contractor, trades, remodeling" },
  { value: "HEALTHCARE", icon: "pulse", desc: "Clinic, therapy, dental, home care" },
  { value: "EDUCATION", icon: "cap", desc: "School, tutoring, childcare" },
  { value: "NONPROFIT", icon: "heart", desc: "Charity, foundation, association" },
  { value: "OTHER", icon: "help", desc: "Something not listed here" },
];

const STRUCTURES: { value: LegalStructure; desc: string }[] = [
  { value: "SOLE_PROPRIETORSHIP", desc: "One owner, not incorporated" },
  { value: "PARTNERSHIP", desc: "Two or more co-owners" },
  { value: "LLC", desc: "Limited liability company" },
  { value: "S_CORP", desc: "Pass-through corporation" },
  { value: "C_CORP", desc: "Standard corporation" },
  { value: "NONPROFIT_CORP", desc: "Tax-exempt nonprofit" },
  { value: "OTHER", desc: "Not listed here" },
];

const EMPLOYEES = [
  { value: 1, label: "Just me" },
  { value: 3, label: "2–5" },
  { value: 12, label: "6–20" },
  { value: 35, label: "21–50" },
  { value: 120, label: "51–200" },
  { value: 250, label: "200+" },
];

const STEPS = ["Basics", "Type", "Structure", "Activities", "Review"] as const;

const SCAN_LINES = [
  "Matching federal requirements",
  "Checking state agencies",
  "Looking up county permits",
  "Reviewing city ordinances",
  "Ranking by urgency",
];

export default function OnboardingPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [scan, setScan] = useState(0);

  const [name, setName] = useState("");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [county, setCounty] = useState("");
  const [employees, setEmployees] = useState(1);
  const [type, setType] = useState<BusinessType | "">("");
  const [structure, setStructure] = useState<LegalStructure | "">("");
  const [activities, setActivities] = useState<string[]>([]);
  const stageRef = useRef<HTMLDivElement>(null);

  const stateName = useMemo(() => US_STATES.find((s) => s.code === state)?.name ?? "", [state]);

  useEffect(() => {
    if (!submitting) return;
    const t = setInterval(() => setScan((s) => Math.min(s + 1, SCAN_LINES.length)), 520);
    return () => clearInterval(t);
  }, [submitting]);

  function validate(s: number): string {
    if (s === 0) {
      if (!name.trim()) return "Give your business a name.";
      if (!state) return "Choose the state you operate in.";
      if (!city.trim()) return "Enter your city.";
    }
    if (s === 1 && !type) return "Pick the option closest to your business.";
    if (s === 2 && !structure) return "Choose your legal structure.";
    return "";
  }

  function go(next: number) {
    if (next > step) {
      for (let s = step; s < next; s++) {
        const msg = validate(s);
        if (msg) {
          setError(msg);
          setStep(s);
          return;
        }
      }
    }
    setError("");
    setDir(next > step ? 1 : -1);
    setStep(next);
    requestAnimationFrame(() => {
      const first = stageRef.current?.querySelector<HTMLElement>("input, button.choice, select");
      first?.focus({ preventScroll: true });
    });
  }

  async function submit() {
    for (let s = 0; s < 3; s++) {
      const msg = validate(s);
      if (msg) {
        setError(msg);
        setDir(-1);
        setStep(s);
        return;
      }
    }
    setError("");
    setScan(0);
    setSubmitting(true);
    const started = Date.now();
    try {
      const res = await fetch("/api/business-profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          businessType: type,
          legalStructure: structure,
          state,
          city: city.trim(),
          county: county.trim() || undefined,
          employeeCount: employees,
          activities,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string; profile?: { id: string }; ruleCount?: number };
      if (res.status === 401) {
        router.push("/login?callbackUrl=/onboarding");
        return;
      }
      if (!res.ok || !body.profile) throw new Error(body.error ?? "We couldn't create your checklist.");
      // Let the scan animation finish so the hand-off feels deliberate.
      const wait = Math.max(0, 2700 - (Date.now() - started));
      await new Promise((r) => setTimeout(r, wait));
      toast({
        title: "Checklist ready",
        description: `${body.ruleCount ?? 0} requirements matched for ${name.trim()}.`,
        tone: "success",
      });
      router.push(`/dashboard/${body.profile.id}`);
    } catch (err) {
      setSubmitting(false);
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (step < STEPS.length - 1) go(step + 1);
    else void submit();
  }

  const toggleActivity = (v: string) =>
    setActivities((list) => (list.includes(v) ? list.filter((a) => a !== v) : [...list, v]));

  return (
    <div className="onb">
      <header className="onb__header">
        <div className="container onb__header-inner">
          <Logo href="/dashboard" />
          <Link href="/dashboard" className="btn btn--ghost btn--sm">
            <Icon name="x" size={15} /> Cancel
          </Link>
        </div>
      </header>

      <main id="main" className="container onb__main">
        <aside className="onb__rail" aria-label="Progress">
          <span className="eyebrow">New business file</span>
          <ol className="onb__steps">
            {STEPS.map((label, i) => (
              <li key={label}>
                <button
                  type="button"
                  className={`onb__step${i === step ? " is-active" : ""}${i < step ? " is-done" : ""}`}
                  onClick={() => go(i)}
                  disabled={submitting}
                  aria-current={i === step ? "step" : undefined}
                >
                  <span className="onb__step-dot">{i < step ? <Icon name="check" size={13} strokeWidth={2.4} /> : i + 1}</span>
                  {label}
                </button>
              </li>
            ))}
          </ol>
          <div className="onb__meter" aria-hidden="true">
            <span style={{ transform: `scaleY(${(step + 1) / STEPS.length})` }} />
          </div>
        </aside>

        <form className="onb__card card" onSubmit={onSubmit} noValidate>
          <div className="onb__ros" aria-hidden="true">
            <Rosette seed={`onb-${step}`} size={300} rings={3} strokeWidth={0.5} />
          </div>
          <div className="onb__progress-mobile mono" aria-hidden="true">
            Step {step + 1} of {STEPS.length}
          </div>

          <div ref={stageRef} key={step} className="onb__stage" style={{ "--dir": dir } as CSSProperties}>
            {step === 0 && (
              <>
                <h1 className="onb__title display">
                  Let&apos;s open a <em>file</em> for your business.
                </h1>
                <p className="onb__lede">Where you operate decides most of what you need.</p>
                <div className="onb__grid">
                  <div className="field onb__span">
                    <label className="field__label" htmlFor="bname">Business name</label>
                    <input id="bname" className="input" placeholder="e.g. Acme Coffee LLC" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
                  </div>
                  <div className="field">
                    <label className="field__label" htmlFor="state">State</label>
                    <select id="state" className="input" value={state} onChange={(e) => setState(e.target.value)}>
                      <option value="">Choose a state…</option>
                      {US_STATES.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label className="field__label" htmlFor="city">City</label>
                    <input id="city" className="input" placeholder="e.g. Austin" value={city} onChange={(e) => setCity(e.target.value)} maxLength={80} />
                  </div>
                  <div className="field">
                    <label className="field__label" htmlFor="county">
                      County <small>optional</small>
                    </label>
                    <input id="county" className="input" placeholder="e.g. Travis County" value={county} onChange={(e) => setCounty(e.target.value)} maxLength={80} />
                  </div>
                  <div className="field">
                    <span className="field__label">Team size</span>
                    <div className="seg" role="radiogroup" aria-label="Team size">
                      {EMPLOYEES.map((e) => (
                        <button
                          key={e.value}
                          type="button"
                          role="radio"
                          aria-checked={employees === e.value}
                          className={`seg__btn${employees === e.value ? " is-on" : ""}`}
                          onClick={() => setEmployees(e.value)}
                        >
                          {e.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <h1 className="onb__title display">
                  What kind of <em>business</em> is it?
                </h1>
                <p className="onb__lede">Pick the closest match — you can refine it with activities later.</p>
                <div className="choice-grid" role="radiogroup" aria-label="Business type">
                  {TYPES.map((t, i) => (
                    <button
                      key={t.value}
                      type="button"
                      role="radio"
                      aria-checked={type === t.value}
                      className={`choice${type === t.value ? " is-on" : ""}`}
                      style={{ "--i": i } as CSSProperties}
                      onClick={() => setType(t.value)}
                    >
                      <span className="choice__icon">
                        <Icon name={t.icon} size={20} />
                      </span>
                      <span className="choice__label">{BUSINESS_TYPE_LABELS[t.value]}</span>
                      <span className="choice__desc">{t.desc}</span>
                      <span className="choice__check" aria-hidden="true">
                        <Icon name="check" size={12} strokeWidth={2.6} />
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <h1 className="onb__title display">
                  How is it <em>structured?</em>
                </h1>
                <p className="onb__lede">Some filings — like annual reports — only apply to certain entity types.</p>
                <div className="choice-grid choice-grid--compact" role="radiogroup" aria-label="Legal structure">
                  {STRUCTURES.map((s, i) => (
                    <button
                      key={s.value}
                      type="button"
                      role="radio"
                      aria-checked={structure === s.value}
                      className={`choice choice--row${structure === s.value ? " is-on" : ""}`}
                      style={{ "--i": i } as CSSProperties}
                      onClick={() => setStructure(s.value)}
                    >
                      <span className="choice__label">{LEGAL_STRUCTURE_LABELS[s.value]}</span>
                      <span className="choice__desc">{s.desc}</span>
                      <span className="choice__check" aria-hidden="true">
                        <Icon name="check" size={12} strokeWidth={2.6} />
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <h1 className="onb__title display">
                  What does it <em>actually do?</em>
                </h1>
                <p className="onb__lede">Select everything that applies. Activities like alcohol or imports add specific permits.</p>
                <div className="activity-grid">
                  {ACTIVITIES.map((a, i) => {
                    const on = activities.includes(a.value);
                    return (
                      <button
                        key={a.value}
                        type="button"
                        role="checkbox"
                        aria-checked={on}
                        className={`activity${on ? " is-on" : ""}`}
                        style={{ "--i": i } as CSSProperties}
                        onClick={() => toggleActivity(a.value)}
                      >
                        <span className="activity__box" aria-hidden="true">
                          <Icon name="check" size={12} strokeWidth={2.8} />
                        </span>
                        {a.label}
                      </button>
                    );
                  })}
                </div>
                <p className="onb__hint">
                  <Icon name="info" size={14} /> None apply? That&apos;s fine — skip ahead.
                </p>
              </>
            )}

            {step === 4 && (
              <>
                <h1 className="onb__title display">
                  Ready to <em>generate.</em>
                </h1>
                <p className="onb__lede">Check the details. You can edit the business name later.</p>
                <dl className="review">
                  {[
                    ["Business", name || "—", 0],
                    ["Location", [city, county, stateName].filter(Boolean).join(", ") || "—", 0],
                    ["Team size", EMPLOYEES.find((e) => e.value === employees)?.label ?? "—", 0],
                    ["Type", type ? BUSINESS_TYPE_LABELS[type] : "—", 1],
                    ["Structure", structure ? LEGAL_STRUCTURE_LABELS[structure] : "—", 2],
                    [
                      "Activities",
                      activities.length
                        ? activities.map((v) => ACTIVITIES.find((a) => a.value === v)?.label ?? v).join(", ")
                        : "None selected",
                      3,
                    ],
                  ].map(([k, v, s]) => (
                    <div key={k as string} className="review__row">
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                      <button type="button" className="link link--sig review__edit" onClick={() => go(s as number)}>
                        Edit
                      </button>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </div>

          {error && (
            <div className="notice notice--danger onb__error" role="alert">
              <Icon name="alert-circle" size={16} /> {error}
            </div>
          )}

          <div className="onb__nav">
            <button type="button" className="btn btn--ghost" onClick={() => go(step - 1)} disabled={step === 0 || submitting}>
              <Icon name="arrow-left" size={16} /> Back
            </button>
            <button type="submit" className={`btn ${step === STEPS.length - 1 ? "btn--sig" : "btn--ink"} btn--lg`} disabled={submitting}>
              {step === STEPS.length - 1 ? (
                <>
                  <Icon name="sparkle" size={17} /> Generate checklist
                </>
              ) : (
                <>
                  Continue <Icon name="arrow-right" size={17} className="icon--nudge" />
                </>
              )}
            </button>
          </div>

          {submitting && (
            <div className="onb__scan" role="status" aria-live="polite">
              <div className="onb__scan-seal" aria-hidden="true">
                <Rosette seed={name || "scan"} size={150} rings={3} strokeWidth={0.6} />
                <Icon name="file-check" size={30} />
              </div>
              <h2 className="display">Drafting your checklist…</h2>
              <ul className="onb__scan-list">
                {SCAN_LINES.map((l, i) => (
                  <li key={l} className={i < scan ? "is-done" : i === scan ? "is-active" : ""}>
                    <span className="onb__scan-icon">
                      {i < scan ? <Icon name="check" size={13} strokeWidth={2.6} /> : i === scan ? <Icon name="loader" size={13} className="spin" /> : null}
                    </span>
                    {l}
                    {i === 0 && stateName ? "" : i === 1 && stateName ? ` · ${stateName}` : i === 3 && city ? ` · ${city}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </form>
      </main>
    </div>
  );
}
