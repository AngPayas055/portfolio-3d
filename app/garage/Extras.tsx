import type { experiences as jobs } from "../portfolio-data";
import Services from "../services/Services";

export default function Extras({
  active,
  experiences,
}: {
  active: string;
  experiences: typeof jobs;
}) {
  if (active === "Services") return <Services />;
  if (active !== "Skills") return null;
  return (
    <section className="section">
      <div className="kicker">DEVELOPER / TOOLKIT</div>
      <h2>Skills<em>.</em></h2>
      <div className="tech-list">
        {[...new Set(experiences.flatMap((e) => e.tech))].map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
    </section>
  );
}
