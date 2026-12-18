"use client";

import { useEffect, useState } from "react";
import { contentFrom, loadContent, type Content } from "./content";
import Garage from "./garage/Garage";
import "./garage/garage.css";
import { api } from "./api-origin";

export default function Home() {
  const [portfolio, setPortfolio] = useState<Content | null>(null);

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

      loadContent(AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]))
        .then(setPortfolio)
        .catch(() => {
          if (!controller.signal.aborted) {
            console.warn(
              "Using bundled portfolio because the API is unavailable",
            );
            setPortfolio(contentFrom({}));
          }
        });
    }, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, []);

  return <Garage portfolio={portfolio} />;
}
