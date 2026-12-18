import { useEffect, useState, useRef } from "react";
import {
  Volume2,
  VolumeX,
  SlidersHorizontal,
  Rotate3D,
  X,
  CarFront,
} from "lucide-react";
import type { projects, experiences } from "../portfolio-data";
import About from "../components/About";
import Experience from "../components/Experience";
import Projects from "../components/Projects";
import Contact from "../components/Contact";
import Extras from "./Extras";
import { sections, controls, type Stop } from "./config";
import type { GarageScene } from "./scene";

type Portfolio = { projects: typeof projects; experiences: typeof experiences };
export default function Garage({ portfolio }: { portfolio: Portfolio }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    engine = useRef<ReturnType<typeof GarageScene> | null>(null);
  const [active, setActive] = useState<Stop>("Home"),
    [arrived, ready] = useState(true),
    [percent, progress] = useState(0),
    [hint, tip] = useState(""),
    [panel, open] = useState(""),
    [failed, setFailed] = useState(false),
    [quality, setQuality] = useState(2),
    [sound, mute] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  function go(s: Stop) {
    setActive(s);
    open("");
    tip("");
    ready(false);
    engine.current?.travel(s);
  }

  useEffect(() => {
    let cancelled = false;
    const data = portfolio;
    const fail = () => {
      if (!cancelled) setFailed(true);
    };
    import("./scene")
      .then(({ GarageScene }) => {
        if (cancelled || !canvas.current) return;
        engine.current = GarageScene(canvas.current, {
          go,
          progress,
          tip,
          ready: () => ready(true),
          fail,
          projects: [
            ...data.experiences
              .filter((j) => /draftal/i.test(j.company))
              .map((j) => j.company),
            ...data.projects.map((p) => p.title),
          ],
          jobs: data.experiences.map((j) => j.company),
        });
      })
      .catch(fail);
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") go("Home");
    }
    window.addEventListener("keydown", escape);
    return () => {
      cancelled = true;
      engine.current?.dispose();
      audio.current?.close();
      window.removeEventListener("keydown", escape);
    };
  }, [portfolio]);
  function ambient() {
    if (!audio.current) {
      const a = (audio.current = new AudioContext());
      for (const f of [60, 119.7, 180.3]) {
        const osc = a.createOscillator(),
          gain = a.createGain();
        osc.frequency.value = f;
        gain.gain.value = 0.012;
        osc.connect(gain).connect(a.destination);
        osc.start();
      }
    }
    if (sound) audio.current.suspend();
    else audio.current.resume();
    mute(!sound);
  }
  if (failed)
    return (
      <main className="garage">
        <div className="load" role="alert">
          Could not load the 3D garage. Check WebGL and your connection.
          <button onClick={() => window.location.reload()}>Retry</button>
        </div>
      </main>
    );
  return (
    <main className="garage">
      <canvas
        ref={canvas}
        aria-label="Honda City garage. Drag to orbit and scroll to zoom."
      />
      <div className="shade" />
      {percent < 100 && (
        <div role="status" className="load">
          OPENING GARAGE &nbsp; {percent}%<progress max="100" value={percent} />
        </div>
      )}
      <div className="garageTop">
        <button
          className="mark"
          onClick={() => go("Home")}
          aria-label="Garage home"
        >
          JM<i>{"//"}</i>
        </button>
        <nav aria-label="Portfolio">
          {sections.map((s) => (
            <button
              key={s}
              disabled={percent < 100}
              aria-current={active === s ? "page" : undefined}
              onClick={() => go(s)}
            >
              {s}
            </button>
          ))}
        </nav>
        <div className="tools">
          <button
            aria-label="Ambient audio"
            aria-pressed={sound}
            onClick={ambient}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            aria-label="Graphics settings"
            onClick={() => open(panel === "graphics" ? "" : "graphics")}
          >
            <SlidersHorizontal />
          </button>
        </div>
      </div>
      {panel === "graphics" && (
        <div className="popover graphics">
          Graphics quality
          {["Low", "Medium", "High"].map((q, i) => (
            <button
              key={q}
              aria-pressed={quality === i}
              onClick={() => {
                engine.current?.quality(i);
                setQuality(i);
                open("");
              }}
            >
              {q}
            </button>
          ))}
        </div>
      )}
      {active === "Home" && percent === 100 && (
        <>
          <div className="identity">
            <div className="tag">
              <b /> FULL-STACK DEVELOPER
            </div>
            <h1>
              Jhon Rey Mendiola<span>.</span>
            </h1>
            <p>I build web apps in Tacloban City, Philippines.</p>
          </div>
          <div className="carTools">
            {panel === "car" && (
              <div className="popover">
                {controls.map((c) => (
                  <button key={c} onClick={() => engine.current?.toggle(c)}>
                    {c === "Lights" ? "Workshop lights" : c}
                  </button>
                ))}
              </div>
            )}
            <button
              className="carBtn"
              aria-expanded={panel === "car"}
              onClick={() => open(panel === "car" ? "" : "car")}
            >
              <CarFront size={19} /> Car controls
            </button>
          </div>
        </>
      )}
      {hint && <div className="hint">{hint}</div>}
      {active !== "Home" && arrived && (
        <div
          className="shell overlay"
          key={active}
          role="region"
          aria-label={active}
        >
          <button
            aria-label="Back to garage"
            className="closePanel"
            onClick={() => go("Home")}
          >
            <X />
          </button>
          {active === "About" && <About />}
          {active === "Experience" && (
            <Experience experiences={portfolio.experiences} />
          )}
          {active === "Projects" && (
            <>
              <Projects projects={portfolio.projects} />
              {!portfolio.projects.some((p) => /draftal/i.test(p.title)) &&
                portfolio.experiences
                  .filter((j) => /draftal/i.test(j.company))
                  .map((j) => (
                    <article key={j.company}>
                      <h3>{j.company}</h3>
                      <p>{j.description}</p>
                    </article>
                  ))}
            </>
          )}
          {active === "Contact" && <Contact />}
          <Extras active={active} experiences={portfolio.experiences} />
        </div>
      )}
      <div className="foot">
        <span>
          01 &nbsp; / &nbsp; HONDA CITY GM2 &nbsp; &middot; &nbsp; 2010
        </span>
        {active === "Home" && (
          <span>
            <Rotate3D size={17} /> Drag to orbit
          </span>
        )}
      </div>
    </main>
  );
}
