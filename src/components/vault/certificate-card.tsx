"use client";

import type { CSSProperties } from "react";
import { Icon } from "@/components/icons";
import { Rosette, WaveBand, hashString } from "@/components/guilloche";
import { useTilt } from "@/components/motion";
import { daysUntil, formatDate } from "@/lib/dates";
import type { DocumentSummaryDTO } from "@/lib/types";
import { fileKind } from "@/components/vault/session";

export type DocState = "expired" | "expiring" | "valid" | "permanent";

export function docState(doc: DocumentSummaryDTO): DocState {
  if (!doc.expiryDate) return "permanent";
  const d = daysUntil(doc.expiryDate);
  if (d < 0) return "expired";
  if (d <= 30) return "expiring";
  return "valid";
}

export function serialFor(doc: DocumentSummaryDTO): string {
  if (doc.documentNumber) return doc.documentNumber;
  return `LGZ-${hashString(doc.id).toString(36).toUpperCase().padStart(7, "0").slice(0, 7)}`;
}

const KIND_LABEL = { pdf: "PDF", image: "IMG", doc: "DOC", file: "FILE" } as const;

export function CertificateCard({
  doc,
  ruleName,
  index,
  fresh,
  onOpen,
}: {
  doc: DocumentSummaryDTO;
  ruleName?: string;
  index: number;
  fresh?: boolean;
  onOpen: () => void;
}) {
  const tilt = useTilt(9);
  const state = docState(doc);
  const days = doc.expiryDate ? daysUntil(doc.expiryDate) : null;
  const kind = fileKind(doc.mimeType);

  return (
    <button
      type="button"
      className={`certcard certcard--${state}${fresh ? " is-fresh" : ""}`}
      style={{ "--i": index } as CSSProperties}
      onClick={onOpen}
      aria-label={`Open ${doc.name}`}
      {...tilt}
    >
      <span className="certcard__paper">
        <WaveBand className="certcard__band" seed={doc.id} width={320} height={18} lines={6} />
        <span className="certcard__ros" aria-hidden="true">
          <Rosette seed={doc.id} size={210} rings={3} strokeWidth={0.55} />
        </span>
        <span className="certcard__holo" aria-hidden="true" />
        <span className="certcard__sheen" aria-hidden="true" />

        <span className="certcard__top">
          <span className="certcard__auth">{doc.issuingAuthority ?? "Issuing authority not set"}</span>
          <span className="certcard__serial mono">{serialFor(doc)}</span>
        </span>

        <span className="certcard__title">{doc.name}</span>

        <span className="certcard__meta">
          <span>
            <em>Issued</em>
            {doc.issuedDate ? formatDate(doc.issuedDate) : "—"}
          </span>
          <span>
            <em>Expires</em>
            {doc.expiryDate ? formatDate(doc.expiryDate) : "No expiry"}
          </span>
          <span>
            <em>Linked to</em>
            {ruleName ?? "Not linked"}
          </span>
        </span>

        <span className="certcard__foot">
          <span className="certcard__kind mono">{KIND_LABEL[kind]}</span>
          <span className={`certcard__stamp stamp ${state === "expired" ? "" : state === "expiring" ? "stamp--warn" : state === "valid" ? "stamp--ok" : "stamp--sig"}`}>
          {state === "expired"
            ? "Expired"
            : state === "expiring"
              ? days === 0
                ? "Due today"
                : `${days}d left`
              : state === "valid"
                ? "Valid"
                : "On file"}
        </span>
          <span className="certcard__open">
            <Icon name="unlock" size={14} /> Decrypt & view
          </span>
        </span>



        {doc.isSample && <span className="certcard__sample mono">Sample</span>}
      </span>
    </button>
  );
}
