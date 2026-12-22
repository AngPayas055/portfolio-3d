"use client";

import { useRef, useState, type FormEvent } from "react";
import { ArrowDownRight, ArrowUpRight, Check, CircleCheck, LoaderCircle } from "lucide-react";
import LinkVisits from "../components/LinkVisits";
import { sendContact } from "../components/sendContact";
import { PanelsTopLeft, CalendarCheck, Blocks, ShieldCheck, Gauge, ServerCog } from "lucide-react";
import type { Offer } from "./offers";
import type { Content } from "../content";
import s from "./services.module.css";

const icons = { PanelsTopLeft, CalendarCheck, Blocks, ShieldCheck, Gauge, ServerCog };

function OfferIcon({ name }: { name: string }) {
  const Icon = Object.hasOwn(icons, name) ? icons[name as keyof typeof icons] : Blocks;
  return <Icon size={26} aria-hidden />;
}

function Cards({ items, choose }: {
  items: Offer[];
  choose: (name: string) => void;
}) {
  return (
    <div className={s.grid}>
      {items.map((offer) => (
        <article key={offer.name}>
          <OfferIcon name={offer.icon} />
          <h4>{offer.name}</h4>
          <strong>{offer.price}</strong>
          {offer.summary && <p>{offer.summary}</p>}
          <ul>
            {offer.features.map((item) => (
              <li key={item}><Check size={16} aria-hidden />{item}</li>
            ))}
          </ul>
          <button data-visit="Choose offer" type="button" onClick={() => choose(offer.name)}
            aria-label={`Get a Quote for ${offer.name}`}>
            Get a Quote <ArrowDownRight size={18} aria-hidden />
          </button>
        </article>
      ))}
    </div>
  );
}

export default function Services({ standalone = false, content }: { standalone?: boolean; content: Content }) {
  const packages = content.services.filter(item => item.kind === "Package");
  const plans = content.services.filter(item => item.kind === "Maintenance");
  const solutions = content.services.filter(item => item.kind === "Solution").map(item => item.name);
  const offers = [...packages, ...plans];
  const example = content.projects.find(project => project.title === "Aramyaw BallClub");
  const email = content.contact.find(item => item.kind === "Email")?.value;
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
      name: read("name"), email: read("email"), website: read("website"), message, linkVisits: read("linkVisits"),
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
          {packages.length > 0 && <a href="#packages">Packages</a>}
          {plans.length > 0 && <a href="#care">Monthly care</a>}
          {solutions.length > 0 && <a href="#solutions">Solutions</a>}
          <a href="#enquiry">Project enquiry</a>
          {!standalone && <a href="/services">Full page ↗</a>}
        </div>
      </header>

      {packages.length > 0 && <><h3 id="packages">Project packages</h3>
      <Cards items={packages} choose={choose} />
      <p>Prices are starting points in US dollars. Final quotes depend on project complexity and requirements.</p></>}

      {plans.length > 0 && <><h3 id="care">Monthly support &amp; maintenance</h3>
      <Cards items={plans} choose={choose} />
      <p>We agree on the scope and limits of each plan before work begins. Hosting, domains, third-party subscriptions and major feature development may cost extra.</p></>}

      {solutions.length > 0 && <><h3 id="solutions">Business solutions</h3>
      <ul className={s.solutions}>
        {solutions.map((item) => <li key={item}><Check size={17} aria-hidden />{item}</li>)}
      </ul></>}
      {example && (
        <aside>
          <span>In practice / League management</span>
          <h4>{example.title}</h4>
          <p>{example.description}</p>
          <a data-visit="Project link" href={example.link} target="_blank" rel="noopener noreferrer">Visit {example.title} <ArrowUpRight size={17} aria-hidden /></a>
        </aside>
      )}

      <div id="enquiry" ref={enquiry} tabIndex={-1} className={s.enquiry} role="region" aria-label="Project enquiry">
        <h3>Tell me about your project</h3>
        <p>Share your goals so I can assess the scope and prepare a quote. {email && <>You can also email <a data-visit="Email link" href={"mailto:" + email}>{email}</a>.</>}</p>
        {notice ? (
          <div role="status">
            <CircleCheck aria-hidden /> {notice}
            <button data-visit="New enquiry" type="button" onClick={() => setNotice("")}>Send another enquiry</button>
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
                <select required name="service" value={service} onChange={(e) => {
                  setService(e.target.value);
                  window.dispatchEvent(new CustomEvent("portfolio-section", { detail: "Change service" }));
                }}>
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
            <LinkVisits disabled={sending} />
            <p>Your brief and contact details go to my private inbox so I can reply.</p>
            {error && <p role="alert">{error}</p>}
            <button data-visit="Send enquiry" disabled={sending}>
              {sending ? <>Sending… <LoaderCircle size={18} aria-hidden /></> : <>Send enquiry <ArrowUpRight size={18} aria-hidden /></>}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
