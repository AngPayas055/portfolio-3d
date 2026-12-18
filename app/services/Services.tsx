"use client";

import { useRef, useState, type FormEvent } from "react";
import { ArrowDownRight, ArrowUpRight, Check, CircleCheck, LoaderCircle } from "lucide-react";
import { sendContact } from "../components/sendContact";
import { projects } from "../portfolio-data";
import { packages, plans, solutions } from "./offers";
import s from "./services.module.css";

const example = projects.find((project) => project.title === "Aramyaw BallClub");
const offers = [...packages, ...plans];

function Cards({ items, choose }: {
  items: typeof offers;
  choose: (name: string) => void;
}) {
  return (
    <div className={s.grid}>
      {items.map((offer) => (
        <article key={offer.name}>
          <offer.icon size={26} aria-hidden />
          <h4>{offer.name}</h4>
          <strong>{offer.price}</strong>
          {offer.summary && <p>{offer.summary}</p>}
          <ul>
            {offer.features.map((item) => (
              <li key={item}><Check size={16} aria-hidden />{item}</li>
            ))}
          </ul>
          <button type="button" onClick={() => choose(offer.name)}
            aria-label={`Get a Quote for ${offer.name}`}>
            Get a Quote <ArrowDownRight size={18} aria-hidden />
          </button>
        </article>
      ))}
    </div>
  );
}

export default function Services({ standalone = false }: { standalone?: boolean }) {
  const Heading = standalone ? "h1" : "h2";
  const [service, setService] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const enquiry = useRef<HTMLDivElement>(null);

  function choose(name: string) {
    if (!sending) {
      setService(name);
      setNotice("");
      setError("");
    }
    enquiry.current?.focus({ preventScroll: true });
    enquiry.current?.scrollIntoView({ block: "start" });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const read = (key: string) => String(fields.get(key) ?? "").trim();
    if (!read("description") || !read("name") || !read("budget") || !read("timeline") || !service) {
      setError("Please complete all required fields, including a project description.");
      return;
    }

    // Keep the entire brief within the inbox's 3,000-character limit.
    const message = [
      "Project enquiry — " + service,
      "Company: " + (read("company") || "Not provided"),
      "Estimated budget: " + read("budget"),
      "Preferred timeline: " + read("timeline"),
      "", read("description"),
    ].join("\n");

    setError("");
    setSending(true);
    const problem = await sendContact({
      name: read("name"), email: read("email"), website: read("website"), message,
    });
    setSending(false);
    if (problem) {
      setError(problem);
      return;
    }
    form.reset();
    setService("");
    setNotice("Thanks! Your enquiry is in my inbox. I’ll follow up by email about your project.");
    enquiry.current?.focus();
  }

  return (
    <section id="services" className={s.root} aria-label="Business services">
      <header>
        <span>Services / Jhon Rey Mendiola</span>
        <Heading>Digital solutions built for your business<em>.</em></Heading>
        <p>From professional websites to custom business systems, I build, deploy, and maintain software tailored to your business needs.</p>
        <div className={s.links}>
          <a href="#packages">Packages</a>
          <a href="#care">Monthly care</a>
          <a href="#solutions">Solutions</a>
          <a href="#enquiry">Project enquiry</a>
          {!standalone && <a href="/services">Full page ↗</a>}
        </div>
      </header>

      <h3 id="packages">Project packages</h3>
      <Cards items={packages} choose={choose} />
      <p>Prices are starting points in US dollars. Final quotes depend on project complexity and requirements.</p>

      <h3 id="care">Monthly support &amp; maintenance</h3>
      <Cards items={plans} choose={choose} />
      <p>We agree on the scope and limits of each plan before work begins. Hosting, domains, third-party subscriptions and major feature development may cost extra.</p>

      <h3 id="solutions">Business solutions</h3>
      <ul className={s.solutions}>
        {solutions.map((item) => <li key={item}><Check size={17} aria-hidden />{item}</li>)}
      </ul>
      {example && (
        <aside>
          <span>In practice / League management</span>
          <h4>{example.title}</h4>
          <p>I built a basketball league management platform where organizers sign in to manage seasons and divisions. Public league registration connects that work with the people joining the league.</p>
          <a href={example.link} target="_blank" rel="noopener noreferrer">Visit {example.title} <ArrowUpRight size={17} aria-hidden /></a>
        </aside>
      )}

      <div id="enquiry" ref={enquiry} tabIndex={-1} className={s.enquiry} role="region" aria-label="Project enquiry">
        <h3>Tell me about your project</h3>
        <p>Share your goals so I can assess the scope and prepare a quote. You can also email <a href="mailto:dev@jmendiola.com">dev@jmendiola.com</a>.</p>
        {notice ? (
          <div role="status">
            <CircleCheck aria-hidden /> {notice}
            <button type="button" onClick={() => setNotice("")}>Send another enquiry</button>
          </div>
        ) : (
          <form method="post" onSubmit={submit} aria-busy={sending}>
            <fieldset disabled={sending}>
              <label>Full name
                <input required name="name" autoComplete="name" maxLength={80} pattern=".*\S.*" />
              </label>
              <label>Company name (optional)
                <input name="company" autoComplete="organization" maxLength={120} />
              </label>
              <label>Email address
                <input required name="email" type="email" autoComplete="email" maxLength={254} pattern=".+@.+\..+" />
              </label>
              <label>Service or package
                <select required name="service" value={service} onChange={(e) => setService(e.target.value)}>
                  <option value="">Select a service</option>
                  {offers.map(({ name }) => <option key={name}>{name}</option>)}
                  <option>Other / Help me choose</option>
                </select>
              </label>
              <label>Estimated budget
                <input required name="budget" maxLength={80} pattern=".*\S.*" placeholder="e.g. AU$2,000 or unsure" />
              </label>
              <label>Preferred timeline
                <input required name="timeline" maxLength={80} pattern=".*\S.*" placeholder="e.g. 6 weeks or flexible" />
              </label>
              <label className={s.wide}>Project description
                <textarea required name="description" rows={5} maxLength={2500}
                  placeholder="What should customers or your team be able to do?" />
              </label>
              <input hidden name="website" autoComplete="off" tabIndex={-1} aria-hidden />
            </fieldset>
            <p>Your brief and contact details go to my private inbox so I can reply.</p>
            {error && <p role="alert">{error}</p>}
            <button disabled={sending}>
              {sending ? <>Sending… <LoaderCircle size={18} aria-hidden /></> : <>Send enquiry <ArrowUpRight size={18} aria-hidden /></>}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
