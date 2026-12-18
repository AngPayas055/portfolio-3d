import type { Content } from "../content";

export default function About({ items }: { items: Content["about"] }) {
  const paragraphs = items.filter(item => item.kind === "Paragraph");
  return (
    <section className="section">
      <div className="kicker">01 / THE PERSON BEHIND THE CODE</div>
      {items.filter(item => item.kind === "Heading").map((item, i) => <h2 key={i}>{item.value}</h2>)}
      <div className="about">
        <div>
          {paragraphs.map((item, i) => <p key={i} className={i === 0 ? "lead" : ""}>{item.value}</p>)}
        </div>
        <div className="facts">
          {items.filter(item => item.kind === "Fact").map((item, i) => (
            <div key={i}><small>{item.label}</small><strong>{item.value}</strong></div>
          ))}
        </div>
      </div>
    </section>
  );
}
