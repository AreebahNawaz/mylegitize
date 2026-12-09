"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Icon, type IconName } from "@/components/icons";

/* ═══════════════════════════════════════════════════════════════════════════
   Toasts
═══════════════════════════════════════════════════════════════════════════ */

export type ToastTone = "neutral" | "success" | "warning" | "danger";

interface ToastItem {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
  leaving?: boolean;
}

interface ToastApi {
  toast: (t: { title: string; description?: string; tone?: ToastTone; duration?: number }) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const TONE_ICON: Record<ToastTone, IconName> = {
  neutral: "info",
  success: "circle-check",
  warning: "alert",
  danger: "alert-circle",
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const idRef = useRef(0);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    setItems((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    const t = setTimeout(() => setItems((list) => list.filter((x) => x.id !== id)), 260);
    timers.current.set(-id, t);
  }, []);

  const toast = useCallback<ToastApi["toast"]>(
    ({ title, description, tone = "neutral", duration = 4200 }) => {
      const id = ++idRef.current;
      setItems((list) => [...list.slice(-3), { id, title, description, tone }]);
      timers.current.set(id, setTimeout(() => dismiss(id), duration));
    },
    [dismiss],
  );

  useEffect(() => {
    const map = timers.current;
    return () => map.forEach((t) => clearTimeout(t));
  }, []);

  const api = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toasts" role="region" aria-label="Notifications" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast toast--${t.tone}${t.leaving ? " is-leaving" : ""}`} role="status">
            <span className="toast__icon">
              <Icon name={TONE_ICON[t.tone]} size={16} />
            </span>
            <div className="toast__body">
              <div className="toast__title">{t.title}</div>
              {t.description && <div className="toast__desc">{t.description}</div>}
            </div>
            <button className="toast__close" onClick={() => dismiss(t.id)} aria-label="Dismiss notification">
              <Icon name="x" size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    // Safe no-op outside the provider (e.g. in isolated tests).
    return { toast: () => {} };
  }
  return ctx;
}

/* ═══════════════════════════════════════════════════════════════════════════
   Layer (modal / drawer) primitives
═══════════════════════════════════════════════════════════════════════════ */

/** Keeps a component mounted for `ms` after `open` turns false so exit animations can play. */
export function usePresence(open: boolean, ms = 280): { mounted: boolean; visible: boolean } {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let raf = 0;
    let t: ReturnType<typeof setTimeout> | undefined;
    if (open) {
      setMounted(true);
      raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(() => setVisible(true));
      });
    } else {
      setVisible(false);
      t = setTimeout(() => setMounted(false), ms);
    }
    return () => {
      cancelAnimationFrame(raf);
      if (t) clearTimeout(t);
    };
  }, [open, ms]);

  return { mounted, visible };
}

let scrollLocks = 0;
function lockScroll() {
  scrollLocks++;
  if (scrollLocks === 1) {
    const sbw = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (sbw > 0) document.body.style.paddingRight = `${sbw}px`;
  }
}
function unlockScroll() {
  scrollLocks = Math.max(0, scrollLocks - 1);
  if (scrollLocks === 0) {
    document.body.style.overflow = "";
    document.body.style.paddingRight = "";
  }
}

/** Open layers, top-most last — only the top layer reacts to Escape / Tab. */
const layerStack: symbol[] = [];

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface LayerProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  label: string;
  variant: "modal" | "drawer";
  className?: string;
  /** Disable closing via backdrop / Escape (e.g. while a request is running). */
  locked?: boolean;
}

function Layer({ open, onClose, children, label, variant, className, locked }: LayerProps) {
  const { mounted, visible } = usePresence(open);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  const lockedRef = useRef(locked);
  const idRef = useRef<symbol>(Symbol("layer"));

  useEffect(() => {
    closeRef.current = onClose;
    lockedRef.current = locked;
  });

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const id = idRef.current;
    layerStack.push(id);
    lockScroll();

    const focusTimer = setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const target = panel.querySelector<HTMLElement>("[data-autofocus]") ?? panel.querySelector<HTMLElement>(FOCUSABLE);
      (target ?? panel).focus({ preventScroll: true });
    }, 40);

    const onKey = (e: KeyboardEvent) => {
      if (layerStack[layerStack.length - 1] !== id) return;
      if (e.key === "Escape" && !lockedRef.current) {
        e.stopPropagation();
        closeRef.current();
      }
      if (e.key === "Tab" && panelRef.current) {
        const nodes = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
          (n) => n.offsetParent !== null,
        );
        if (nodes.length === 0) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);

    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKey);
      const at = layerStack.lastIndexOf(id);
      if (at !== -1) layerStack.splice(at, 1);
      unlockScroll();
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <div className={`layer layer--${variant}${visible ? " is-open" : ""}`}>
      <div className="layer__backdrop" onClick={() => !locked && onClose()} aria-hidden="true" />
      <div
        ref={panelRef}
        className={`layer__panel ${variant}${className ? ` ${className}` : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Modal(props: Omit<LayerProps, "variant">) {
  return <Layer {...props} variant="modal" />;
}

export function Drawer(props: Omit<LayerProps, "variant">) {
  return <Layer {...props} variant="drawer" />;
}

/* ═══════════════════════════════════════════════════════════════════════════
   Confirm dialog
═══════════════════════════════════════════════════════════════════════════ */

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = "Confirm",
  tone = "danger",
  busy = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  tone?: "danger" | "ink";
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} label={title} locked={busy} className="confirm">
      <div className="confirm__icon" data-tone={tone}>
        <Icon name={tone === "danger" ? "alert" : "info"} size={20} />
      </div>
      <h2 className="confirm__title">{title}</h2>
      <div className="confirm__body">{body}</div>
      <div className="confirm__actions">
        <button className="btn btn--line" onClick={onClose} disabled={busy} data-autofocus>
          Cancel
        </button>
        <button className={`btn ${tone === "danger" ? "btn--danger" : "btn--ink"}`} onClick={onConfirm} disabled={busy}>
          {busy && <Icon name="loader" size={15} className="spin" />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
