"use client";

import { useEffect, useState } from "react";
import { projects, experiences } from "./portfolio-data";
import Footer from "./components/Footer";
import Contact from "./components/Contact";
import Projects from "./components/Projects";
import Experience from "./components/Experience";
import About from "./components/About";
import HomeHero from "./components/Home";
import Sidebar, { type Section } from "./components/Sidebar";
import LoadingScreen from "./components/LoadingScreen";

import { api } from "./api-origin";

export default function Home() {
  const [portfolio, setPortfolio] = useState({ projects, experiences });

  useEffect(() => {
    if (!api) return;
    const controller = new AbortController();
    // Wait until after React's development effect replay.
    const timer = window.setTimeout(() => {
      let session: string | undefined;
      try {
        session = sessionStorage.getItem("portfolio-tab") || crypto.randomUUID();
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

      fetch(api + "/api/portfolio", { signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) return;
          const data = await response.json();
          if (Array.isArray(data.projects) && Array.isArray(data.experiences)) {
            setPortfolio(data);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) console.warn("Using bundled portfolio");
        });
    }, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, []);

  const [active, setActive] = useState<Section>("Home");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const timer = window.setTimeout(
      () => setLoading(false),
      reduced ? 100 : 2300,
    );

    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      {loading && (
        <LoadingScreen onSkip={() => setLoading(false)} />
      )}
      <main
        inert={loading}
        aria-hidden={loading}
        className={`shell theme-${active.toLowerCase()}`}
      >        
        <Sidebar active={active} setActive={setActive} />
        <div className="content">
          <header>
            PORTFOLIO / 2026
            <span>DESIGN × DEVELOPMENT</span>
          </header>
          {active === "Home" && (<HomeHero setActive={setActive} />)}
          {active === "About" && (<About />)}
          {active === "Experience" && (<Experience experiences={portfolio.experiences} />)}
          {active === "Projects" && (<Projects projects={portfolio.projects} />)}
          {active === "Contact" && (<Contact />)}
          <Footer />
        </div>
      </main>
    </>
  );
}
