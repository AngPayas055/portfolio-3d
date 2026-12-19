"use client";

import { useEffect, useState } from "react";
import { contentFrom, loadContent, type Content } from "./content";
import Garage from "./garage/Garage";
import "./garage/garage.css";


export default function Home() {
  const [portfolio, setPortfolio] = useState<Content | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    // Wait until after React's development effect replay.
    const timer = window.setTimeout(() => {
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
