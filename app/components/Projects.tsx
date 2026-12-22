import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { projects as defaults } from "../portfolio-data";

const available: string[] = JSON.parse(
  process.env.NEXT_PUBLIC_PROJECT_MEDIA ?? "[]",
);
export default function Projects({ projects }: { projects: typeof defaults }) {
  return (
    <section className="section">
      <div className="kicker">03 / SELECTED WORK</div>

      <h2>
        Projects<em>.</em>
      </h2>

      <div className="projects">
        {projects.map((project, index) => (
          <article key={project.title}>
            <div className="projecttop">
              <small>0{index + 1} / SELECTED PROJECT</small>

              <a
                data-visit="Project link" href={project.link}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${project.title}`}
              >
                <ArrowUpRight size={22} />
              </a>
            </div>

            <div>
              <h3>
                <a
                  data-visit="Project link" href={project.link}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {project.title}
                </a>
              </h3>

              <p>{project.description}</p>
              {project.image &&
                (!project.image.startsWith("/projects/") ||
                  available.includes(project.image)) && (
                  <Image
                    unoptimized
                    loading="lazy"
                    width={600}
                    height={340}
                    src={project.image}
                    alt={project.title + " preview"}
                    onError={(e) => {
                      e.currentTarget.hidden = true;
                    }}
                  />
                )}
            </div>

            <div
              className="tech-list"
              aria-label={`Technologies used for ${project.title}`}
            >
              {project.tech.map((tech) => (
                <span key={tech}>{tech}</span>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
