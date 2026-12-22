// From UICapsule "Formation" by Kaiyu Hsu, MIT (see LICENSE.md). What differs from the original:
// - the page's own scroll turns the cards (it no longer takes over the wheel), so the page scrolls on to the catalogue;
// - every card is a link to its piece, a drag never counts as a click, and faded-out cards can't be picked;
// - onFocus reports the front card in place of the built-in counter;
// - plain CSS classes (formation.css) in place of Tailwind, and the site's own background.

import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from "react";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";

import type { FmLayout, FormationMode, Pose, Work as BaseWork } from "./poses";
import {
  clamp,
  copyPose,
  easeInOut,
  focusScore,
  getLayout,
  HOVER_EASE,
  HOVER_ZOOM,
  lerpPose,
  MORPH_DUR,
  MORPH_STAGGER,
  PARALLAX_MAX,
  PERSP,
  poseFor,
  poseTransform,
  SPRING,
  SWAP_BAND,
  SWAP_FLOOR,
  SWAP_SPEED_REF,
} from "./poses";

export interface Work extends BaseWork {
  href: string;
}

const noop = () => undefined;

interface CardState {
  index: number;
  cur: Pose;
  from: Pose;
  hov: number;
  swap: number;
  prevZ: number;
  outer: HTMLAnchorElement | null;
  inner: HTMLDivElement | null;
}

interface Tuning {
  cardScale: number;
  morphDuration: number;
  morphStagger: number;
  parallax: number;
}

interface LoopState {
  raf: number;
  lastTime: number;
  onScreen: boolean;
  visible: boolean;
  reduced: boolean;
  browse: number;
  vel: number;
  morphing: boolean;
  morphMs: number;
  seeded: boolean;
  cards: CardState[];
  layout: FmLayout | null;
  box: { h: number; left: number; top: number; w: number };
  mode: FormationMode;
  tuning: Tuning;
  hoverCard: CardState | null;
  lastFocused: CardState | null;
  curTX: number;
  curTY: number;
  cursor: { x: number; y: number; inside: boolean };
  press: { x: number; y: number; id: number; committed: boolean } | null;
  lastX: number;
}

const zeroPose = () => ({
  o: 0,
  rx: 0,
  ry: 0,
  rz: 0,
  s: 1,
  x: 0,
  y: 0,
  z: 0,
});

const createState = (mode: FormationMode, tuning: Tuning) => {
  const state: LoopState = {
    box: { h: 0, left: 0, top: 0, w: 0 },
    browse: 0,
    cards: [],
    curTX: 0,
    curTY: 0,
    cursor: { inside: false, x: 0, y: 0 },
    hoverCard: null,
    lastFocused: null,
    lastTime: 0,
    lastX: 0,
    layout: null,
    mode,
    morphMs: 0,
    morphing: false,
    onScreen: true,
    press: null,
    raf: 0,
    reduced: false,
    seeded: false,
    tuning,
    vel: 0,
    visible: true,
  };

  return state;
};

const makeCards = (
  count: number,
  outers: readonly (HTMLAnchorElement | null)[],
  inners: readonly (HTMLDivElement | null)[],
) =>
  Array.from({ length: count }, (_, index) => ({
    cur: zeroPose(),
    from: zeroPose(),
    hov: 0,
    index,
    inner: inners[index] ?? null,
    outer: outers[index] ?? null,
    prevZ: 0,
    swap: 0,
  })) satisfies CardState[];

const applyCardSizes = (cards: CardState[], L: FmLayout) => {
  for (const card of cards) {
    const { outer } = card;

    if (!outer) {
      continue;
    }

    outer.style.width = `${L.cardW}px`;
    outer.style.height = `${L.cardH}px`;
    outer.style.marginLeft = `${-L.cardW / 2}px`;
    outer.style.marginTop = `${-L.cardH / 2}px`;
  }
};

const isDragging = (s: LoopState) => s.press?.committed === true;

const hoverHit = (st: LoopState, px: number, py: number) => {
  const { box } = st;

  const inRect = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const l = r.left - box.left;
    const t = r.top - box.top;

    return px >= l && px <= l + r.width && py >= t && py <= t + r.height;
  };

  const stickyCard = st.hoverCard;

  if (stickyCard && stickyCard.cur.o >= 0.5 && stickyCard.outer && inRect(stickyCard.outer)) {
    return stickyCard;
  }

  let best: CardState | null = null;
  let bestZ = -Infinity;

  for (const card of st.cards) {
    if (card.cur.o < 0.5) {
      continue;
    }

    const el = card.outer;

    if (!el) {
      continue;
    }

    if (inRect(el) && card.cur.z > bestZ) {
      bestZ = card.cur.z;
      best = card;
    }
  }

  return best;
};

const renderStatic = (
  st: LoopState,
  parallaxEl: HTMLDivElement | null,
  onFocus: (index: number) => void,
) => {
  const L = st.layout;

  if (!L) {
    return;
  }

  let focused: CardState | null = null;
  let best = Infinity;

  for (const card of st.cards) {
    const p = poseFor(st.mode, card.index, L, 0);
    copyPose(card.cur, p);

    if (card.outer) {
      card.outer.style.transform = poseTransform(p);
      card.outer.style.opacity = String(p.o);
      card.outer.style.pointerEvents = p.o < 0.5 ? "none" : "";
    }

    card.inner?.style.setProperty("--hv", "0");
    const score = focusScore(p);

    if (score < best) {
      best = score;
      focused = card;
    }
  }

  if (parallaxEl) {
    parallaxEl.style.transform = "";
  }

  if (focused) {
    onFocus(focused.index);
  }
};

export interface FormationProps {
  works: Work[];
  /** Formation the cards hold; changing it morphs every card to the new one. */
  mode?: FormationMode;
  /** Multiplies the viewport-derived card size. */
  cardScale?: number;
  cornerRadius?: number;
  /** Extra image scale on the hovered card, 0 for none. */
  hoverZoom?: number;
  /** Maximum cursor lean in degrees. */
  parallax?: number;
  perspective?: number;
  /** Per-card morph length in milliseconds. */
  morphDuration?: number;
  /** Delay between the first and last card's morph start in milliseconds. */
  morphStagger?: number;
  /** Called with the index of the hovered card, or of the front one. */
  onFocus: (index: number) => void;
}

export const Formation = ({
  works,
  mode = "flat",
  cardScale = 1,
  cornerRadius = 12,
  hoverZoom = HOVER_ZOOM,
  parallax = PARALLAX_MAX,
  perspective = PERSP,
  morphDuration = MORPH_DUR,
  morphStagger = MORPH_STAGGER,
  onFocus,
}: FormationProps) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const parallaxRef = useRef<HTMLDivElement | null>(null);
  const onFocusRef = useRef(onFocus);
  onFocusRef.current = onFocus;
  const draggedRef = useRef(false);
  const outersRef = useRef<(HTMLAnchorElement | null)[]>([]);
  const innersRef = useRef<(HTMLDivElement | null)[]>([]);
  const stateRef = useRef(createState(mode, { cardScale, morphDuration, morphStagger, parallax }));

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = stateRef.current;

    if (st.press) {
      return;
    }

    const lx = e.clientX - st.box.left;
    const ly = e.clientY - st.box.top;
    st.cursor.x = lx;
    st.cursor.y = ly;
    st.cursor.inside = true;
    st.lastX = lx;
    draggedRef.current = false;
    st.press = { committed: false, id: e.pointerId, x: lx, y: ly };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = stateRef.current;
    const { press } = st;

    if (press && press.id !== e.pointerId) {
      return;
    }

    const lx = e.clientX - st.box.left;
    const ly = e.clientY - st.box.top;
    st.cursor.x = lx;
    st.cursor.y = ly;
    st.cursor.inside = true;

    if (press && !st.morphing) {
      if (!press.committed) {
        const dist = Math.hypot(lx - press.x, ly - press.y);

        if (dist > 8) {
          press.committed = true;
          draggedRef.current = true;

          try {
            rootRef.current?.setPointerCapture(press.id);
          } catch (error) {
            if (!(error instanceof DOMException)) {
              throw error;
            }
          }
        }
      }

      if (press.committed) {
        const gain = st.mode === "flat" || st.mode === "ring" ? 1.4 : 1;
        const d = (lx - st.lastX) * gain;
        st.browse += d;
        st.vel = d;
      }
    }

    st.lastX = lx;
  };

  const endPress = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = stateRef.current;
    const { press } = st;

    if (!press || press.id !== e.pointerId) {
      return;
    }

    const root = rootRef.current;

    if (root?.hasPointerCapture(press.id) === true) {
      root.releasePointerCapture(press.id);
    }

    st.press = null;
  };

  const onClickCapture = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (draggedRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const onPointerLeave = () => {
    const st = stateRef.current;

    if (st.press && !st.press.committed) {
      st.press = null;
    }

    if (isDragging(st)) {
      return;
    }

    st.cursor.inside = false;
    st.hoverCard = null;
  };

  useEffect(() => {
    stateRef.current.tuning = { cardScale, morphDuration, morphStagger, parallax };
  }, [cardScale, morphDuration, morphStagger, parallax]);

  useEffect(() => {
    const root = rootRef.current;

    if (!root) {
      return noop;
    }

    const st = stateRef.current;
    const n = works.length;
    const cards = makeCards(n, outersRef.current, innersRef.current);
    st.cards = cards;
    st.hoverCard = null;
    st.lastFocused = null;
    st.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const { box } = st;

    const measure = () => {
      const r = root.getBoundingClientRect();
      box.left = r.left;
      box.top = r.top;

      if (r.width < 1 || r.height < 1) {
        return false;
      }

      const w = Math.round(r.width);
      const h = Math.round(r.height);
      const changed = w !== box.w || h !== box.h;
      box.w = w;
      box.h = h;

      return changed;
    };

    const relayout = () => {
      if (!measure()) {
        return;
      }

      const L = getLayout(box.w, box.h, n, st.tuning.cardScale);
      st.layout = L;

      if (!st.cursor.inside) {
        st.cursor.x = box.w / 2;
        st.cursor.y = box.h / 2;
      }

      applyCardSizes(cards, L);

      if (st.reduced) {
        renderStatic(st, parallaxRef.current, onFocusRef.current);
      }
    };

    relayout();

    const updateCounter = () => {
      let focused = st.hoverCard;

      if (!focused) {
        let best = Infinity;

        for (const card of cards) {
          const score = focusScore(card.cur);

          if (score < best) {
            best = score;
            focused = card;
          }
        }
      }

      if (focused && focused !== st.lastFocused) {
        st.lastFocused = focused;

        onFocusRef.current(focused.index);
      }
    };

    const staggerDenom = Math.max(1, n - 1);

    const advancePoses = (L: FmLayout, mode2: FormationMode, dt: number) => {
      if (st.morphing) {
        st.morphMs += dt;
        let allDone = true;
        const { morphDuration: dur, morphStagger: stagger } = st.tuning;

        for (const card of cards) {
          const p = clamp((st.morphMs - (stagger * card.index) / staggerDenom) / dur, 0, 1);

          if (p < 1) {
            allDone = false;
          }

          lerpPose(card.cur, card.from, poseFor(mode2, card.index, L, 0), easeInOut(p));
        }

        if (allDone) {
          st.morphing = false;
        }

        return;
      }

      for (const card of cards) {
        const t2 = poseFor(mode2, card.index, L, st.browse);
        const { cur } = card;

        if (!st.seeded || (mode2 === "tilt" && Math.abs(t2.x - cur.x) > L.W)) {
          copyPose(cur, t2);
        } else {
          lerpPose(cur, cur, t2, SPRING);
        }
      }

      st.seeded = true;
    };

    const swapTarget = (card: CardState, L: FmLayout) => {
      let tgt = 0;
      const a = card.cur;

      for (const other of cards) {
        if (other === card) {
          continue;
        }

        const b = other.cur;

        if (
          Math.abs(a.x - b.x) < (L.cardW * a.s + L.cardW * b.s) / 2 &&
          Math.abs(a.y - b.y) < (L.cardH * a.s + L.cardH * b.s) / 2
        ) {
          const gapNow = a.z - b.z;
          const prox = Math.max(0, 1 - Math.abs(gapNow) / SWAP_BAND);
          const gapPrev = card.prevZ - other.prevZ;
          const cross = Math.min(1, Math.abs(gapNow - gapPrev) / SWAP_SPEED_REF);
          const v = prox * cross;

          if (v > tgt) {
            tgt = v;
          }
        }
      }

      return tgt;
    };

    const frame = (now: number) => {
      const L = st.layout;

      if (!L) {
        st.raf = requestAnimationFrame(frame);

        return;
      }

      const dt = Math.min(50, now - (st.lastTime || now));
      st.lastTime = now;
      const mode2 = st.mode;
      const dragging = isDragging(st);

      const rr = root.getBoundingClientRect();
      box.left = rr.left;
      box.top = rr.top;

      if (dragging || st.morphing) {
        st.hoverCard = null;
      } else if (st.cursor.inside) {
        st.hoverCard = hoverHit(st, st.cursor.x, st.cursor.y);
      }

      root.style.cursor = dragging ? "grabbing" : "grab";

      if (!dragging && !st.morphing) {
        st.browse += st.vel;
        st.vel *= 0.92;

        if (Math.abs(st.vel) < 0.02) {
          st.vel = 0;
        }
      }

      const lean = st.tuning.parallax;
      const ty = (st.cursor.x / L.W - 0.5) * lean;
      const tx = (0.5 - st.cursor.y / L.H) * lean;
      st.curTX += (tx - st.curTX) * 0.06;
      st.curTY += (ty - st.curTY) * 0.06;

      if (parallaxRef.current) {
        parallaxRef.current.style.transform = `rotateX(${st.curTX}deg) rotateY(${st.curTY}deg)`;
      }

      advancePoses(L, mode2, dt);

      for (const card of cards) {
        card.hov += ((card === st.hoverCard ? 1 : 0) - card.hov) * HOVER_EASE;
      }

      for (const card of cards) {
        card.swap += (swapTarget(card, L) - card.swap) * 0.3;
      }

      for (const card of cards) {
        const { cur } = card;

        if (card.outer) {
          card.outer.style.transform = poseTransform(cur);
          card.outer.style.opacity = String(cur.o * (1 - card.swap * (1 - SWAP_FLOOR)));
          card.outer.style.pointerEvents = cur.o < 0.5 ? "none" : "";
        }

        card.inner?.style.setProperty("--hv", String(card.hov));
        card.prevZ = cur.z;
      }

      updateCounter();
      st.raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (!st.raf && !st.reduced) {
        st.lastTime = 0;
        st.raf = requestAnimationFrame(frame);
      }
    };

    const stop = () => {
      if (st.raf) {
        cancelAnimationFrame(st.raf);
        st.raf = 0;
      }
    };

    const evalRun = () => {
      if (st.onScreen && st.visible) {
        start();
      } else {
        stop();
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;

        if (!entry) {
          return;
        }

        st.onScreen = entry.isIntersecting;
        evalRun();
      },
      { threshold: 0 },
    );

    io.observe(root);

    const onVis = () => {
      st.visible = document.visibilityState === "visible";
      evalRun();
    };

    document.addEventListener("visibilitychange", onVis);

    const ro = new ResizeObserver(() => {
      relayout();
    });

    ro.observe(root);
    window.addEventListener("resize", relayout);

    // the page scrolls past the pinned stage, and the distance scrolled turns the cards
    let lastY = window.scrollY;

    const onScroll = () => {
      const delta = window.scrollY - lastY;
      lastY = window.scrollY;

      // ignore jumps (coming back from a piece, landing from the warp)
      if (st.reduced || st.morphing || !st.onScreen || Math.abs(delta) > box.h) {
        return;
      }

      const gain = st.mode === "flat" || st.mode === "ring" ? 0.6 : 0.8;
      const impulse = -delta * gain;
      st.browse += impulse;
      st.vel = impulse * 0.25;
    };

    window.addEventListener("scroll", onScroll, { passive: true });

    if (!st.reduced) {
      start();
    }

    const inners = cards.map((c) => c.inner).filter((el): el is HTMLDivElement => el !== null);
    let cancelled = false;
    let tween: gsap.core.Tween | null = null;

    if (st.reduced) {
      gsap.set(inners, { filter: "none", opacity: 1, scale: 1, yPercent: 0 });
    } else if (inners.length) {
      gsap.set(inners, {
        filter: "blur(10px)",
        opacity: 0,
        scale: 0.7,
        yPercent: 8,
      });

      const playWhenReady = async () => {
        await document.fonts.ready;

        if (cancelled) {
          return;
        }

        tween = gsap.to(inners, {
          delay: 0.1,
          duration: 1,
          ease: "power4.out",
          filter: "blur(0px)",
          opacity: 1,
          scale: 1,
          stagger: { each: 0.035, from: "edges" },
          yPercent: 0,
        });
      };

      void playWhenReady();
    }

    return () => {
      cancelled = true;
      tween?.kill();
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", relayout);
      window.removeEventListener("scroll", onScroll);
      st.seeded = false;
      st.morphing = false;
      box.w = 0;
      box.h = 0;
    };
  }, [works]);

  useEffect(() => {
    const st = stateRef.current;
    const { box } = st;

    if (box.w < 1 || box.h < 1) {
      return;
    }

    const L = getLayout(box.w, box.h, st.cards.length, cardScale);
    st.layout = L;
    applyCardSizes(st.cards, L);

    if (st.reduced) {
      renderStatic(st, parallaxRef.current, onFocusRef.current);
    }
  }, [cardScale]);

  useEffect(() => {
    const st = stateRef.current;

    if (st.mode === mode) {
      return;
    }

    st.mode = mode;

    if (st.reduced) {
      renderStatic(st, parallaxRef.current, onFocusRef.current);

      return;
    }

    for (const card of st.cards) {
      copyPose(card.from, card.cur);
    }

    st.browse = 0;
    st.vel = 0;
    st.morphing = true;
    st.morphMs = 0;
  }, [mode]);

  return (
    <div
      ref={rootRef}
      className="fm-root"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPress}
      onPointerCancel={endPress}
      onPointerLeave={onPointerLeave}
      onClickCapture={onClickCapture}
    >
      <div className="fm-scene" style={{ perspective: `${perspective}px` }}>
        <div ref={parallaxRef} className="fm-lean">
          {works.map((work, index) => (
            <a
              key={index}
              ref={(el) => {
                outersRef.current[index] = el;
              }}
              href={work.href}
              // the catalogue below lists the same pieces once each, for the keyboard and screen readers
              tabIndex={-1}
              draggable={false}
              aria-label={work.title}
              className="fm-card"
            >
              <div
                ref={(el) => {
                  innersRef.current[index] = el;
                }}
                className="fm-face"
                style={{ borderRadius: cornerRadius }}
              >
                <div
                  className="fm-pic"
                  style={{
                    backgroundImage: `url(${work.image})`,
                    transform: `scale(calc(1 + ${hoverZoom} * var(--hv, 0)))`,
                  }}
                />
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};
