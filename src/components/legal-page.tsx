import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export function LegalPage({
  title,
  updated,
  sections,
}: {
  title: string;
  updated: string;
  sections: { title: string; body: string }[];
}) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="legal">
        <div className="container container--narrow">
          <span className="eyebrow enter">Legal</span>
          <h1 className="display enter" style={{ animationDelay: "60ms" }}>{title}</h1>
          <p className="legal__updated enter" style={{ animationDelay: "120ms" }}>Last updated {updated}</p>
          {sections.map((s) => (
            <section key={s.title} className="legal__section">
              <h2>{s.title}</h2>
              <p>{s.body}</p>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
