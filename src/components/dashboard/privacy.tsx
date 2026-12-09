"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { signOut } from "next-auth/react";
import { Icon, type IconName } from "@/components/icons";
import { Modal, useToast } from "@/components/overlay";
import { formatDate, timeAgo } from "@/lib/dates";

interface AccessEvent {
  id: string;
  at: string;
  action: string;
  documentName: string;
  you: boolean;
  ip: string | null;
  device: string;
}

const GUARANTEES: { icon: IconName; title: string; body: string }[] = [
  { icon: "eye-slash", title: "No AI on your data", body: "Your documents and business details are never read, summarised or used to train any AI model." },
  { icon: "key", title: "Zero-knowledge vault", body: "Files are encrypted in your browser. Without your passphrase the stored ciphertext is unreadable — to us too." },
  { icon: "users", title: "Never sold or shared", body: "No data brokers, no advertisers, no partners. Agencies only get what you choose to submit yourself." },
  { icon: "activity", title: "No trackers", body: "No ad pixels, no third-party analytics, no session replay. Fonts and scripts are served from our own origin." },
  { icon: "download", title: "Take it with you", body: "Export every record we hold about you as a readable JSON file, any time." },
  { icon: "trash", title: "Erase on request", body: "Delete your account and every business, checklist, file and log is wiped immediately." },
];

const ACTION_LABEL: Record<string, { label: string; icon: IconName }> = {
  upload: { label: "Sealed & uploaded", icon: "upload" },
  download: { label: "Ciphertext fetched for decryption", icon: "unlock" },
};

export function PrivacyTab({ profileId }: { profileId: string }) {
  const { toast } = useToast();
  const [events, setEvents] = useState<AccessEvent[] | null>(null);
  const [exporting, setExporting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/business-profiles/${profileId}/access-log`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      const body = (await res.json()) as { events?: AccessEvent[] };
      setEvents(body.events ?? []);
    } catch {
      setEvents([]);
    }
  }, [profileId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function exportData() {
    setExporting(true);
    try {
      const res = await fetch("/api/account", { cache: "no-store" });
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `legitize-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast({ title: "Export ready", description: "Every record we hold, as JSON.", tone: "success" });
    } catch {
      toast({ title: "Export failed", tone: "danger" });
    } finally {
      setExporting(false);
    }
  }

  async function deleteAccount() {
    setDeleting(true);
    const res = await fetch("/api/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: "DELETE" }),
    }).catch(() => null);
    if (res?.ok) {
      toast({ title: "Account erased", description: "Everything has been deleted.", tone: "success" });
      await signOut({ callbackUrl: "/" });
    } else {
      setDeleting(false);
      toast({ title: "Couldn't delete the account", tone: "danger" });
    }
  }

  return (
    <div className="privacy">
      <section className="privacy__hero card">
        <div className="privacy__shield" aria-hidden="true">
          <Icon name="shield-check" size={34} />
          <span />
          <span />
        </div>
        <div>
          <span className="eyebrow eyebrow--plain">Privacy Center</span>
          <h2 className="display">
            Your data answers <em>to you.</em>
          </h2>
          <p>
            Legitize is built so that the most sensitive things you store — licenses, tax IDs, permits — are unreadable to
            anyone but you. Here&apos;s exactly what that means, and every time your vault was touched.
          </p>
        </div>
      </section>

      <div className="guarantees">
        {GUARANTEES.map((g, i) => (
          <div key={g.title} className="guarantee" style={{ "--i": i } as CSSProperties}>
            <span className="guarantee__icon">
              <Icon name={g.icon} size={18} />
            </span>
            <h3>{g.title}</h3>
            <p>{g.body}</p>
            <span className="guarantee__check">
              <Icon name="check" size={12} strokeWidth={2.6} /> Enforced
            </span>
          </div>
        ))}
      </div>

      <section className="ledger-panel card">
        <div className="ledger-panel__head">
          <div>
            <span className="eyebrow eyebrow--plain">Access ledger</span>
            <h3>Every touch of your vault</h3>
          </div>
          <button className="btn btn--line btn--sm" onClick={() => void load()}>
            <Icon name="refresh" size={14} /> Refresh
          </button>
        </div>
        {events === null ? (
          <div className="stack">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skel" style={{ height: 52 }} />
            ))}
          </div>
        ) : events.length === 0 ? (
          <p className="muted">No vault activity yet. Uploads and decryptions will be listed here.</p>
        ) : (
          <ol className="ledger-list">
            {events.map((e, i) => {
              const meta = ACTION_LABEL[e.action] ?? { label: e.action, icon: "activity" as IconName };
              return (
                <li key={e.id} style={{ "--i": Math.min(i, 12) } as CSSProperties}>
                  <span className="ledger-list__icon">
                    <Icon name={meta.icon} size={14} />
                  </span>
                  <div className="ledger-list__main">
                    <strong>{e.documentName}</strong>
                    <span>
                      {meta.label} · {e.you ? "you" : "another session"} · {e.device}
                      {e.ip ? ` · ${e.ip}` : ""}
                    </span>
                  </div>
                  <time className="mono" dateTime={e.at} title={formatDate(e.at)}>
                    {timeAgo(e.at)}
                  </time>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="data-controls">
        <div className="data-control card">
          <Icon name="download" size={20} />
          <div>
            <h3>Export my data</h3>
            <p>Download every record Legitize holds about your account as a readable JSON file.</p>
          </div>
          <button className="btn btn--ink" onClick={() => void exportData()} disabled={exporting}>
            {exporting ? <Icon name="loader" size={15} className="spin" /> : <Icon name="download" size={15} />} Export JSON
          </button>
        </div>
        <div className="data-control data-control--danger card">
          <Icon name="trash" size={20} />
          <div>
            <h3>Erase my account</h3>
            <p>Permanently deletes every business, checklist, document, file and log. This cannot be undone.</p>
          </div>
          <button className="btn btn--danger" onClick={() => setConfirmOpen(true)}>
            <Icon name="trash" size={15} /> Erase everything
          </button>
        </div>
      </section>

      <Modal open={confirmOpen} onClose={() => !deleting && setConfirmOpen(false)} label="Erase account" locked={deleting} className="confirm">
        <div className="confirm__icon">
          <Icon name="alert" size={20} />
        </div>
        <h2 className="confirm__title">Erase everything?</h2>
        <div className="confirm__body">
          Every business, checklist, sealed document and access record will be destroyed immediately. Type <b>DELETE</b> to
          confirm.
        </div>
        <input
          className="input"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="DELETE"
          aria-label="Type DELETE to confirm"
          style={{ marginBottom: 18, textAlign: "center", letterSpacing: "0.2em" }}
          data-autofocus
        />
        <div className="confirm__actions">
          <button className="btn btn--line" onClick={() => setConfirmOpen(false)} disabled={deleting}>
            Cancel
          </button>
          <button className="btn btn--danger" onClick={() => void deleteAccount()} disabled={typed !== "DELETE" || deleting}>
            {deleting && <Icon name="loader" size={15} className="spin" />} Erase forever
          </button>
        </div>
      </Modal>
    </div>
  );
}
