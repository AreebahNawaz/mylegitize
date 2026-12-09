"use client";

import type { CSSProperties } from "react";
import { Icon } from "@/components/icons";
import { JURISDICTION_LABELS, JURISDICTION_LEVELS, STATUS_LABELS } from "@/lib/constants";
import { hostOf } from "@/components/dashboard/mission";
import { STATUS_TONE } from "@/components/dashboard/checklist";
import type { ChecklistItemDTO } from "@/lib/types";

/** Every official agency page relevant to this business, grouped by jurisdiction. */
export function PortalsTab({ items }: { items: ChecklistItemDTO[] }) {
  const withPortal = items.filter((i) => i.rule.officialPortal && i.status !== "NOT_REQUIRED");
  const needs = withPortal.filter((i) => i.status === "MISSING" || i.status === "EXPIRED" || i.status === "EXPIRING_SOON");

  if (withPortal.length === 0) {
    return (
      <div className="empty empty--compact">
        <Icon name="landmark" size={26} />
        <p>No official portals for this business yet.</p>
      </div>
    );
  }

  return (
    <div className="portals">
      <div className="portals__intro card">
        <span className="portals__seal" aria-hidden="true">
          <Icon name="landmark" size={22} />
        </span>
        <div>
          <h2 className="display">
            Apply at the <em>source.</em>
          </h2>
          <p>
            These are the official agency pages for every requirement on your list. Legitize never files, pays or submits
            anything for you — and never shares your details with these agencies. You go direct.
          </p>
        </div>
        <div className="portals__count">
          <strong className={needs.length ? "is-bad" : ""}>{needs.length}</strong>
          <span>need a visit now</span>
        </div>
      </div>

      {JURISDICTION_LEVELS.map((level) => {
        const list = withPortal.filter((i) => i.rule.jurisdictionLevel === level);
        if (list.length === 0) return null;
        return (
          <section key={level} className="portals__group">
            <h3 className="portals__level">
              <span className="mono">{JURISDICTION_LABELS[level]}</span>
              <i />
            </h3>
            <div className="portals__grid">
              {list.map((i, idx) => {
                const tone = STATUS_TONE[i.status];
                const urgent = i.status === "MISSING" || i.status === "EXPIRED" || i.status === "EXPIRING_SOON";
                return (
                  <a
                    key={i.id}
                    href={i.rule.officialPortal!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`gov-card gov-card--${tone}${urgent ? " is-urgent" : ""}`}
                    style={{ "--i": idx } as CSSProperties}
                  >
                    <span className="gov-card__top">
                      <span className={`pill pill--${tone}`}>
                        <span className="pill__dot" /> {STATUS_LABELS[i.status]}
                      </span>
                      <Icon name="arrow-up-right" size={18} className="gov-card__arrow" />
                    </span>
                    <span className="gov-card__auth">{i.rule.issuingAuthority ?? "Official agency"}</span>
                    <span className="gov-card__name">{i.rule.name}</span>
                    <span className="gov-card__task">
                      {i.status === "MISSING"
                        ? "Apply here"
                        : i.status === "EXPIRED" || i.status === "EXPIRING_SOON"
                          ? "Renew here"
                          : i.status === "PENDING"
                            ? "Check application status"
                            : "Verify or update your record"}
                      {i.rule.estimatedCost ? ` · ${i.rule.estimatedCost}` : ""}
                    </span>
                    <span className="gov-card__host mono">
                      <Icon name="shield-check" size={13} /> {hostOf(i.rule.officialPortal)}
                    </span>
                  </a>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
