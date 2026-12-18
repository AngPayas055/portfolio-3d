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
export default function Garage({ portfolio }: { portfolio: Portfolio | null }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    engine = useRef<ReturnType<typeof GarageScene> | null>(null);
  const [active, setActive] = useState<Stop>("Home"),
    [arrived, ready] = useState(true),
    [target, progress] = useState(10),
    [revealed, reveal] = useState(false),
    [cue, guide] = useState(""),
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
    if (!portfolio) return;
    let cancelled = false;
    const data = portfolio;
    const fail = () => {
      if (!cancelled) setFailed(true);
    };
    import("./scene")
      .then(({ GarageScene }) => {
        if (cancelled || !canvas.current) return;
        progress(25);
        engine.current = GarageScene(canvas.current, {
          guide,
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
  useEffect(() => {
    if (revealed) engine.current?.startTour();
  }, [revealed]);
  const demo = controls.includes(cue);
  const showMenu = panel === "car" || demo;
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
    <main
      className="garage"
      onClickCapture={() => engine.current?.stopTour()}
      onKeyDownCapture={() => engine.current?.stopTour()}
    >
      <canvas
        ref={canvas}
        aria-label="Honda City garage. Drag to orbit and scroll to zoom."
      />
      <div className="shade" />
      {!revealed && (
        <GarageLoader
          target={portfolio ? Math.max(18, target) : target}
          reveal={reveal}
        />
      )}
      {revealed && portfolio && (
        <>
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
          {active === "Home" && (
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
              <div
                className="carTools"
                data-guided={cue === "controls" || demo}
              >
                {showMenu && (
                  <div className="popover" data-preview={demo}>
                    {controls.map((c) => (
                      <button
                        key={c}
                        data-cue={cue === c}
                        onClick={() => engine.current?.toggle(c)}
                      >
                        {c === "Lights" ? "Workshop lights" : c}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  className="carBtn"
                  aria-expanded={showMenu}
                  onClick={() => open(showMenu ? "" : "car")}
                >
                  <CarFront size={19} /> Car controls
                </button>
              </div>
            </>
          )}
          {hint && !cue && <div className="hint">{hint}</div>}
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
              <span className="orbitPrompt" data-guided={cue === "orbit"}>
                <Rotate3D size={17} /> Drag or swipe to orbit
              </span>
            )}
            {cue && (
              <button
                className="endTour"
                onClick={() => engine.current?.stopTour()}
              >
                End intro <X size={15} />
              </button>
            )}
          </div>
        </>
      )}
    </main>
  );
}

function GarageLoader({
  target,
  reveal,
}: {
  target: number;
  reveal: (value: boolean) => void;
}) {
  const [percent, setPercent] = useState(0);
  // Smooth out jumps from cached files without getting ahead of scene readiness.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setPercent((value) => Math.min(value + 1, target));
    }, 16);
    return () => window.clearInterval(timer);
  }, [target]);
  useEffect(() => {
    if (percent !== 100) return;
    const timer = window.setTimeout(() => reveal(true), 420);
    return () => window.clearTimeout(timer);
  }, [percent, reveal]);
  return (
    <div className="load">
      <div role="status">
        {percent === 100
          ? "Found it. Let’s roll!"
          : "Looking for the 10mm socket…"}
      </div>
      <progress aria-label="Loading garage" max={100} value={percent} />
      <strong aria-hidden="true">{percent}%</strong>
    </div>
  );
}
