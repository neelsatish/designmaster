// Where "Yeah" lands: the pieces as sixteen cards that regroup from a ring to an arc, a tilted ring and a gallery as
// the page scrolls past the pinned stage. This mounts the React island (Formation.tsx) and drives its formation from
// the scroll; the words and the stripes round it are plain HTML in index.html.
import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Formation } from "./Formation";
import type { FormationMode } from "./poses";
import { deal } from "./deck.js";
import "./formation.css";

interface Piece { id: string; area: string; title: string; kind: string; draft: boolean; glow: string; piece?: string }
interface Area { id: string; name: string }

const MODES: FormationMode[] = ["flat", "tilt", "ring", "gallery"];

const App = ({ section, areas, projects }: { section: HTMLElement; areas: Area[]; projects: Piece[] }) => {
  const [mode, setMode] = useState<FormationMode>("flat");

  const cards = useMemo<{ p: Piece; src: string }[]>(() => deal(areas, projects), [areas, projects]);
  const works = useMemo(() => cards.map(({ p, src }) => ({ title: p.title, image: src, href: `#${p.id}` })), [cards]);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const bars = [...section.querySelectorAll<HTMLElement>(".fm-steps i")];
    const onScroll = () => {
      const r = section.getBoundingClientRect();
      if (!r.height) return;
      const travel = r.height - (section.firstElementChild as HTMLElement).offsetHeight;
      const x = Math.min(0.9999, Math.max(0, -(r.top - 64) / Math.max(1, travel))) * MODES.length;
      const k = Math.floor(x);
      section.dataset.mode = MODES[k];
      bars.forEach((b, i) => b.style.setProperty("--p", String(Math.min(1, Math.max(0, x - i)))));
      setMode(MODES[k]);
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); };
  }, [section]);

  const caption = (i: number) => {
    const { p } = cards[i];
    section.style.setProperty("--glow", p.glow);              // the stage takes the light of the piece in front
    section.querySelector(".fm-title")!.textContent = p.title;
    section.querySelector(".fm-kind")!.textContent = p.draft ? "Not made yet" : `${areas.find((a) => a.id === p.area)!.name}, ${p.kind.toLowerCase()}`;
  };

  return <Formation works={works} mode={mode} cornerRadius={6} onFocus={caption} />;
};

export function mountFormation(section: HTMLElement, data: { areas: Area[]; projects: Piece[] }) {
  createRoot(section.querySelector(".fm-mount")!).render(<App section={section} {...data} />);
}
