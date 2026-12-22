import ContactForm from "./ContactForm";
import { ArrowUpRight, BriefcaseBusiness, Code2, FileText, Mail } from "lucide-react";
import { contactHref, type Content } from "../content";
export default function Contact({ items }: { items: Content["contact"] }) {
  return (
    <section className="section contact">
      <div className="kicker">
        04 / LET&apos;S CONNECT
      </div>

      <h2>
        Have something
        <br />
        <em>in mind?</em>
      </h2>

      <div className="contact-grid">
        <div className="contact-info">
          <p className="lead">
            I&apos;m always interested in a good conversation
            about products, teams and ideas worth building.
          </p>

          <div className="links">
            {items.map((item, i) => {
              const Icon = item.kind === "Email" ? Mail : item.kind === "CV" ? FileText :
                item.label === "GitHub" ? Code2 : BriefcaseBusiness;
              return (
                <a key={i} data-visit="Contact link" href={contactHref(item)} target="_blank" rel="noopener noreferrer">
                  <Icon size={20} /> {item.label} <ArrowUpRight size={22} />
                </a>
              );
            })}
          </div>
        </div>
        <ContactForm />
      </div>
    </section>
  )
}
