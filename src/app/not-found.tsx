import Link from "next/link";
import { Icon } from "@/components/icons";

export default function NotFound() {
  return (
    <main id="main" className="state-page">
      <div className="state-page__inner enter">
        <div className="state-page__code display">
          4<em>0</em>4
        </div>
        <h1 className="display">No record on file.</h1>
        <p>The page you asked for doesn&apos;t exist, or it was moved to another drawer.</p>
        <div className="state-page__actions">
          <Link href="/" className="btn btn--ink">
            <Icon name="arrow-left" size={16} /> Back home
          </Link>
          <Link href="/dashboard" className="btn btn--line">
            Open dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
