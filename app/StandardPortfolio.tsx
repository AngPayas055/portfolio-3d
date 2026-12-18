"use client";

import Services from "./services/Services";
import Link from "next/link";
import { projects, experiences, socialLinks } from "./portfolio-data";

type Props = {
  projects?: typeof projects;
  experiences?: typeof experiences;
  garageFailed?: boolean;
};

export default function StandardPortfolio({
  projects: work = projects,
  experiences: jobs = experiences,
  garageFailed,
}: Props) {
  return (
    <main className="min-h-screen bg-[#101318] text-white">
      <div className="mx-auto max-w-4xl px-6 py-8 [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-orange-300">
        <nav className="flex flex-wrap gap-5 text-sm" aria-label="Portfolio">
          <a href="#projects">Projects</a>
          <a href="#services">Services</a>
          <a href="#experience">Experience</a>
          <a href={socialLinks.resume}>View CV</a>
          <a href="mailto:dev@jmendiola.com">Contact</a>
        </nav>
        <header className="py-14">
          <p className="font-mono text-sm uppercase tracking-widest text-[#ff956a]">Full-stack developer</p>
          <h1 className="my-4 text-5xl font-bold tracking-tight sm:text-7xl">
            Jhon Rey Mendiola<span className="text-[#ff662e]">.</span>
          </h1>
          <p>I build web apps in Tacloban City, Philippines.</p>
          <div className="mt-6 flex flex-wrap gap-5 text-[#ff956a]">
            <a href="mailto:dev@jmendiola.com">dev@jmendiola.com</a>
            <a href={socialLinks.github}>GitHub</a>
            <a href={socialLinks.linkedin}>LinkedIn</a>
          </div>
          <div className="mt-6 text-sm text-gray-300">
            {garageFailed && <span role="status">The 3D garage couldn’t load. </span>}
             {garageFailed ? (
              <button className="underline underline-offset-4" onClick={() => window.location.reload()}>Retry garage</button>
            ) : (
              <Link href="/" prefetch={false}>Visit the 3D garage</Link>
            )}
          </div>
        </header>
        <section id="projects">
          <h2 className="mb-5 text-3xl font-bold">Projects</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {work.map((project) => (
              <article key={project.title} className="rounded-xl border border-white/15 bg-white/5 p-5">
                <h3 className="text-xl font-bold">
                  <a href={project.link}>{project.title} ↗</a>
                </h3>
                <p className="my-4 leading-relaxed text-gray-300">{project.description}</p>
                <p className="text-sm text-[#ff956a]">{project.tech.join(" · ")}</p>
              </article>
            ))}
          </div>
        </section>
        <div className="pt-14"><Services /></div>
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
