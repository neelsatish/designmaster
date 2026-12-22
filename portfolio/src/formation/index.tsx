// Where "Yeah" lands: the pieces as sixteen cards that regroup from a ring to an arc, a tilted ring and a gallery as
// the page scrolls past the pinned stage. This mounts the React island (Formation.tsx) and drives its formation from
// the scroll; the words and the stripes round it are plain HTML in index.html.
import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Formation } from "./Formation";
import type { FormationMode } from "./poses";
import { MOMENTS } from "./moments.js";
import "./formation.css";

interface Piece { id: string; area: string; num: string; title: string; kind: string; piece?: keyof typeof MOMENTS }
interface Area { id: string; name: string }

const MODES: FormationMode[] = ["flat", "tilt", "ring", "gallery"];

const App = ({ section, areas, projects }: { section: HTMLElement; areas: Area[]; projects: Piece[] }) => {
  const [mode, setMode] = useState<FormationMode>("flat");

  // each area has four cards (three views of its real piece, one placeholder); deal them so that no two views of one
  // piece sit side by side
  const cards = useMemo(() => {
    const decks = areas.map((a) => projects.filter((p) => p.area === a.id)
      .flatMap((p) => Array.from({ length: p.piece ? MOMENTS[p.piece].length : 1 }, (_, i) => ({ p, src: `./formation/${p.id}-${i + 1}.webp` }))));
    const most = Math.max(...decks.map((d) => d.length));
    return Array.from({ length: most }, (_, r) => decks.flatMap((d, i) => d[(r + i) % most] ?? [])).flat();
  }, [areas, projects]);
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
    section.querySelector(".fm-num")!.textContent = p.num;
    section.querySelector(".fm-title")!.textContent = p.title;
    section.querySelector(".fm-kind")!.textContent = `${areas.find((a) => a.id === p.area)!.name}, ${p.kind.toLowerCase()}`;
  };

  return <Formation works={works} mode={mode} cornerRadius={8} onFocus={caption} />;
};

export function mountFormation(section: HTMLElement, data: { areas: Area[]; projects: Piece[] }) {
  createRoot(section.querySelector(".fm-mount")!).render(<App section={section} {...data} />);
}
