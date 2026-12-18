import type { Content } from "../content";
import Services from "../services/Services";

export default function Extras({
  active,
  content,
}: {
  active: string;
  content: Content;
}) {
  if (active === "Services") return <Services content={content} />;
  if (active !== "Skills") return null;
  return (
    <section className="section">
      <div className="kicker">DEVELOPER / TOOLKIT</div>
      <h2>Skills<em>.</em></h2>
      <div className="tech-list">
        {content.skills.map(({ name: t }) => (
          <span key={t}>{t}</span>
        ))}
      </div>
    </section>
  );
}
