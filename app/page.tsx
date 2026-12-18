"use client";

import { useEffect, useState } from "react";
import { projects, experiences } from "./portfolio-data";
import Garage from "./garage/Garage";
import "./garage/garage.css";
import { api } from "./api-origin";

export default function Home() {
  const [portfolio, setPortfolio] = useState<{
    projects: typeof projects;
    experiences: typeof experiences;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    // Wait until after React's development effect replay.
    const timer = window.setTimeout(() => {
      let session: string | undefined;
      try {
        session =
          sessionStorage.getItem("portfolio-tab") || crypto.randomUUID();
        sessionStorage.setItem("portfolio-tab", session);
      } catch {
        // Count the page load even when tab storage is unavailable.
        session = undefined;
      }
      fetch(api + "/api/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session }),
        keepalive: true,
      })
        .then((response) => {
          if (!response.ok) console.warn("Visit tracking unavailable");
        })
        .catch(() => console.warn("Visit tracking unavailable"));

      fetch(api + "/api/portfolio", {
        cache: "no-store",
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
      })
        .then(async (response) => {
          if (!response.ok) throw new Error("Portfolio unavailable");
          const data = await response.json();
          if (Array.isArray(data.projects) && Array.isArray(data.experiences)) {
            setPortfolio(data);
          } else throw new Error("Invalid portfolio response");
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            console.warn(
              "Using bundled portfolio because the API is unavailable",
            );
            setPortfolio({ projects, experiences });
          }
        });
    }, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, []);

  if (!portfolio)
    return (
      <main className="garage">
        <div className="load" role="status">
          LOADING PORTFOLIO
        </div>
      </main>
    );
  return <Garage portfolio={portfolio} />;
}
