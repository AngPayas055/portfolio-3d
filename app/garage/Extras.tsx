import type { experiences as jobs } from "../portfolio-data";
const services = [
  [
    "Website development",
    "Responsive websites built with React, Next.js and TypeScript.",
  ],
  [
    "Custom web applications",
    "Dashboards, registration flows and role-based admin tools.",
  ],
  [
    "API integration",
    "Connect your systems with Xero, Airtable and Google Workspace.",
  ],
  [
    "Maintenance",
    "Bug fixes, performance improvements and deployment support.",
  ],
];
export default function Extras({
  active,
  experiences,
}: {
  active: string;
  experiences: typeof jobs;
}) {
  if (active !== "Skills" && active !== "Services") return null;
  return (
    <section className="section">
      <div className="kicker">DEVELOPER / TOOLKIT</div>
      <h2>
        {active}
        <em>.</em>
      </h2>
      {active === "Skills" ? (
        <div className="tech-list">
          {[...new Set(experiences.flatMap((e) => e.tech))].map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      ) : (
        services.map(([k, v]) => (
          <article key={k}>
            <h3>{k}</h3>
            <p>{v}</p>
          </article>
        ))
      )}
    </section>
  );
}
