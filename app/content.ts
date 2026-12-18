import { projects, experiences, socialLinks } from "./portfolio-data";
import { packages, plans, solutions, type Offer } from "./services/offers";
import { api } from "./api-origin";

export type Content = {
  projects: typeof projects;
  experiences: typeof experiences;
  about: { kind: string; label?: string; value: string }[];
  contact: { kind: string; label: string; value: string }[];
  skills: { name: string }[];
  services: (Offer & { kind: string })[];
};

export const defaults: Content = {
  projects, experiences,
  about: [
    { kind: "Heading", value: "A developer who cares about the details." },
    { kind: "Paragraph", value: "I'm Jhon Rey, a full-stack developer based in Tacloban City. Over the past five years, I've worked across product teams, agencies and independent projects." },
    { kind: "Paragraph", value: "I enjoy building interfaces that feel easy to use and systems that are dependable behind the scenes. My work spans React and Next.js on the frontend, with Node.js, Express and databases on the backend." },
    { kind: "Paragraph", value: "Outside work, you'll probably find me cycling, playing chess or spending time with my family." },
    { kind: "Fact", label: "LOCATION", value: "Tacloban City, Philippines" },
    { kind: "Fact", label: "FOCUS", value: "Full-stack web development" },
    { kind: "Fact", label: "EXPERIENCE", value: "5+ years" },
    { kind: "Fact", label: "TOOLS", value: "Next.js, TypeScript, Node.js, MongoDB" },
  ],
  contact: [
    { kind: "Email", label: "dev@jmendiola.com", value: "dev@jmendiola.com" },
    { kind: "Link", label: "GitHub", value: socialLinks.github },
    { kind: "Link", label: "LinkedIn", value: socialLinks.linkedin },
    { kind: "CV", label: "View CV", value: socialLinks.resume },
  ],
  skills: [],
  services: [
    ...packages.map(item => ({ ...item, kind: "Package" })),
    ...plans.map(item => ({ ...item, kind: "Maintenance" })),
    ...solutions.map(name => ({ name, kind: "Solution", price: "", icon: "Blocks", features: [] })),
  ],
};

export function contentFrom(data: Partial<Content>): Content {
  const jobs = data.experiences ?? experiences;
  return {
    projects: data.projects ?? projects,
    experiences: jobs,
    about: data.about ?? defaults.about,
    contact: data.contact ?? defaults.contact,
    services: data.services ?? defaults.services,
    skills: data.skills ?? [...new Set(jobs.flatMap(job => job.tech))].map(name => ({ name })),
  };
}

export function contactHref(item: Content["contact"][number]) {
  return item.kind === "Email" ? "mailto:" + item.value : item.value;
}

export async function loadContent(signal = AbortSignal.timeout(5000)) {
  const response = await fetch(api + "/api/portfolio", { cache: "no-store", signal });
  if (!response.ok) throw new Error("Portfolio unavailable");
  return contentFrom(await response.json());
}
