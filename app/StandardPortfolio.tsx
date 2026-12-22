"use client";

import Services from "./services/Services";
import Link from "next/link";
import { contactHref, type Content } from "./content";

type Props = { content: Content; garageFailed?: boolean };

export default function StandardPortfolio({ content, garageFailed }: Props) {
  const { projects: work, experiences: jobs, about, contact, skills } = content;
  const cv = contact.find(item => item.kind === "CV");
  return (
    <main className="min-h-screen bg-[#101318] text-white">
      <div className="mx-auto max-w-4xl px-6 py-8 [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-orange-300">
        <nav className="flex flex-wrap gap-5 text-sm" aria-label="Portfolio">
          <a href="#projects">Projects</a>
          <a href="#services">Services</a>
          <a href="#experience">Experience</a>
          {cv && <a data-visit="View CV" href={cv.value}>{cv.label}</a>}
          {contact.length > 0 && <a href="#contact">Contact</a>}
        </nav>
        <header className="py-14">
          <p className="font-mono text-sm uppercase tracking-widest text-[#ff956a]">Full-stack developer</p>
          <h1 className="my-4 text-5xl font-bold tracking-tight sm:text-7xl">
            Jhon Rey Mendiola<span className="text-[#ff662e]">.</span>
          </h1>
          <p>I build web apps in Tacloban City, Philippines.</p>
          <div id="contact" className="mt-6 flex flex-wrap gap-5 text-[#ff956a]">
            {contact.map((item, i) => <a key={i} data-visit="Contact link" href={contactHref(item)}>{item.label}</a>)}
          </div>
          <div className="mt-6 text-sm text-gray-300">
            {garageFailed && <span role="status">The 3D garage couldn’t load. </span>}
             {garageFailed ? (
              <button data-visit="Retry garage" className="underline underline-offset-4" onClick={() => window.location.reload()}>Retry garage</button>
            ) : (
              <Link href="/" prefetch={false}>Visit the 3D garage</Link>
            )}
          </div>
        </header>
        {about.length > 0 && <section className="mb-10 space-y-3">
          {about.map((item, i) => item.kind === "Heading"
            ? <h2 key={i} className="text-3xl font-bold">{item.value}</h2>
            : <p key={i} className="text-gray-300">{item.label && <b>{item.label} · </b>}{item.value}</p>)}
        </section>}
        {skills.length > 0 && <section className="mb-10">
          <h2 className="text-3xl font-bold">Skills</h2>
          <p className="text-[#ff956a]">{skills.map(item => item.name).join(" · ")}</p>
        </section>}
        <section id="projects">
          <h2 className="mb-5 text-3xl font-bold">Projects</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {work.map((project) => (
              <article key={project.title} className="rounded-xl border border-white/15 bg-white/5 p-5">
                <h3 className="text-xl font-bold">
                  <a data-visit="Project link" href={project.link}>{project.title} ↗</a>
                </h3>
                <p className="my-4 leading-relaxed text-gray-300">{project.description}</p>
                <p className="text-sm text-[#ff956a]">{project.tech.join(" · ")}</p>
              </article>
            ))}
          </div>
        </section>
        <div className="pt-14"><Services content={content} /></div>
        <section id="experience" className="pt-12">
          <h2 className="mb-5 text-3xl font-bold">Experience</h2>
          {jobs.map((job) => (
            <article key={job.company} className="border-t border-white/15 py-6">
              <p className="font-mono text-sm text-[#ff956a]">{job.period}</p>
              <h3 className="my-2 text-xl font-bold">{job.company} · {job.role}</h3>
              <p className="leading-relaxed text-gray-300">{job.description}</p>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
