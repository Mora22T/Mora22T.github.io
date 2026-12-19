import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { kindColor, matchFilter, type content, type Filter } from "./content";
import { Bidi } from "./Bidi";

type T = ReturnType<typeof content>;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const vtName = (name: string) => ({ "--vtn": name }) as CSSProperties;

// Filter changes run inside a view transition: steps that stay slide to their new place, the rest fade.
// Names are only applied during the transition so the theme's circular reveal still sees one root snapshot.
function morph(update: () => void) {
  if (!document.startViewTransition || reduced()) return update();
  const root = document.documentElement;
  root.classList.add("vt-steps");
  const vt = document.startViewTransition(() => flushSync(update));
  vt.finished.finally(() => root.classList.remove("vt-steps"));
}

export function Roadmap({ t, ar }: { t: T; ar: boolean }) {
  const { c, steps, kindLabel, tabLabel, arrow, ext, status } = t;
  const [filter, setFilter] = useState<Filter>("All");
  const [tech, setTech] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [active, setActive] = useState<string>(steps[0].id);
  const [focusId, setFocusId] = useState<string>(steps[0].id);
  const list = useRef<HTMLOListElement>(null);
  const fill = useRef<HTMLDivElement>(null);

  const visible = steps.filter((s) => matchFilter(s, filter));
  const hits = (s: (typeof steps)[number]) => !tech || s.stack.includes(tech);
  const hitCount = visible.filter((s) => tech && s.stack.includes(tech)).length;

  // The step crossing the middle of the viewport is the active one.
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive((e.target as HTMLElement).dataset.step!);
    }, { rootMargin: "-45% 0px -50% 0px" });
    list.current?.querySelectorAll("[data-step]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [filter]);

  // The rail fills up to the middle of the viewport. One transform write per frame.
  useEffect(() => {
    let frame = 0;
    const paint = () => {
      frame = 0;
      if (!list.current || !fill.current) return;
      const r = list.current.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight / 2 - r.top) / r.height));
      fill.current.style.transform = `scaleY(${p})`;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(paint); };
    paint();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); cancelAnimationFrame(frame); };
  }, [filter]);

  const goTo = (id: string, smooth: boolean) => {
    const el = document.getElementById(`step-${id}`);
    if (!el) return;
    setFocusId(id);
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "center", behavior: smooth && !reduced() ? "smooth" : "instant" });
  };

  // Roving focus: arrows/Home/End move between steps, Enter/Space opens the focused one.
  const onKey = (e: KeyboardEvent<HTMLOListElement>) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>("[data-step]");
    if (!card) return;
    const ids = visible.map((s) => s.id);
    const i = ids.indexOf(card.dataset.step!);
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: ids.length - 1 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      goTo(ids[Math.max(0, Math.min(ids.length - 1, to))], false);
    } else if ((e.key === "Enter" || e.key === " ") && e.target === card && steps.find((s) => s.id === card.dataset.step)?.stack.length) {
      e.preventDefault();
      setOpen(open === card.dataset.step ? null : card.dataset.step!);
    }
  };

  const pickFilter = (id: Filter) => morph(() => {
    setFilter(id);
    setOpen(null);
    const first = steps.find((s) => matchFilter(s, id));
    if (first && !matchFilter(steps.find((s) => s.id === focusId)!, id)) setFocusId(first.id);
  });
  const pickTech = (k: string | null) => setTech((cur) => (cur === k ? null : k));

  let prevYear: string | null = null;
  const nowIndex = visible.findIndex((s) => s.future);
  const nowLabel = new Intl.DateTimeFormat(ar ? "ar-EG-u-nu-latn" : "en", { month: "short", year: "numeric" }).format(new Date());

  return (
    <section id="roadmap" aria-labelledby="roadmap-title" className="relative z-1 mx-auto max-w-[1200px] scroll-mt-20 px-5 pt-[clamp(56px,8vw,96px)] pb-[clamp(40px,6vw,64px)]">
      <h2 id="roadmap-title" className="m-0 font-head text-[clamp(30px,5vw,46px)] font-semibold tracking-(--ls) text-balance text-fg">{c.roadTitle}</h2>
      <p className="mt-3 mb-0 max-w-[640px] text-[17px] leading-[1.75] text-pretty text-faint">{c.roadSub}</p>

      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label={c.navRoad}>
        {(["All", "Work", "Uni"] as const).map((id) => {
          const on = filter === id;
          const n = steps.filter((s) => matchFilter(s, id)).length;
          return (
            <button key={id} aria-pressed={on} data-readout={`filter: ${id.toLowerCase()} (${n})`} onClick={() => pickFilter(id)}
              className={`tab inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 py-0 font-body text-[14px] font-semibold ${on ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface text-muted"}`}>
              {tabLabel[id]}
              <span className={`min-w-5 rounded-full px-2 py-0.5 text-[12px] tabular-nums ${on ? "bg-accent-ink text-accent" : "bg-surface2 text-muted"}`}>{n}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-10">
        <div>
          {/* a tech picked from a step's stack chips: say what's highlighted and offer a way out */}
          {tech && (
            <p className="m-0 mb-6 flex flex-wrap items-baseline gap-x-4 gap-y-1 font-mono text-[13px] text-muted">
              <span aria-live="polite"><Bidi text={status(visible.length, tech, hitCount)} on={ar} /></span>
              <button className="lnk hit cursor-pointer border-0 bg-transparent p-0 font-body text-[13px] font-semibold text-accent" onClick={() => pickTech(null)}>{c.clear}</button>
            </p>
          )}
          <ol ref={list} className="relative m-0 list-none p-0 ps-8 sm:ps-10" onKeyDown={onKey}>
            <li aria-hidden="true" className="rail absolute inset-y-2 start-1.5 w-0.5 overflow-hidden rounded-[2px] sm:start-2.5">
              <div ref={fill} className="rail-fill absolute inset-0 bg-accent" />
            </li>
            {visible.map((s, i) => {
              const isOpen = open === s.id;
              const yearMark = s.year !== prevYear;
              prevYear = s.year;
              const color = kindColor[s.kind];
              const panel = `details-${s.id}`;
              const match = hits(s);
              return (
                <li key={s.id} className="tl-item reveal" style={vtName(`step-${s.id}`)}>
                  {i === nowIndex && (
                    <div className="now relative mt-2 mb-6 flex items-center gap-3">
                      <span className="absolute -start-[30px] size-4 rounded-full border-4 border-bg bg-accent sm:-start-[37px]" aria-hidden="true" />
                      <span className="font-mono text-[13px] font-medium text-accent">{c.now} · {nowLabel}</span>
                      <span className="h-px flex-1 bg-rail" aria-hidden="true" />
                    </div>
                  )}
                  {yearMark && (
                    <p className="relative mt-2 mb-4 font-grotesk text-[clamp(28px,5vw,40px)] font-medium text-faint tabular-nums">{s.year}</p>
                  )}
                  <article id={`step-${s.id}`} data-step={s.id} data-dim={!match} data-future={s.future || undefined}
                    tabIndex={focusId === s.id ? 0 : -1} onFocus={() => setFocusId(s.id)}
                    aria-labelledby={`title-${s.id}`}
                    className={`step tl-step relative mb-5 rounded-[20px] ${active === s.id ? "is-active" : ""}`}>
                    <div className="dot absolute -start-[29px] top-7 box-border size-3.5 rounded-full border-2 bg-bg sm:-start-9" aria-hidden="true"
                      style={{ color, borderColor: color }} />
                    <div className="card rounded-[20px] border bg-surface p-[clamp(16px,4vw,24px)]" style={{ borderColor: isOpen ? color : "var(--border)" }}>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono text-[13px] text-muted">{s.date}</span>
                        <span className="rounded-full border px-2 py-0.5 text-[12px] font-semibold" style={{ color, borderColor: color }}>{kindLabel[s.kind]}</span>
                        {tech && match && <span dir="ltr" className="rounded-md bg-accent px-2 py-0.5 text-[12px] font-semibold text-accent-ink">{tech}</span>}
                      </div>
                      <h3 id={`title-${s.id}`} className="mt-3 mb-0 font-head text-[22px] font-semibold text-balance text-fg">{s.title}</h3>
                      <p className="mt-1 mb-0 text-[14px] text-accent"><Bidi text={s.org} on={ar} /></p>
                      {s.chain && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {s.chain.map((name, j) => (
                            <span key={name} className="inline-flex items-center gap-2">
                              <span dir="ltr" className="rounded-lg bg-surface2 px-3 py-1 text-[13px] font-semibold text-fg">{name}</span>
                              {j < s.chain!.length - 1 && <span aria-hidden="true" className="text-accent">{arrow}</span>}
                            </span>
                          ))}
                        </div>
                      )}
                      <p className="mt-3 mb-0 max-w-[70ch] text-[15px] leading-[1.75] text-pretty text-muted"><Bidi text={s.text} on={ar} /></p>
                      <div className="mt-4 flex flex-wrap items-center gap-4">
                        {s.stack.length > 0 && (
                          <button className="more min-h-10 cursor-pointer rounded-lg border border-line bg-transparent px-4 py-0 font-body text-[13px] font-semibold text-fg"
                            aria-expanded={isOpen} aria-controls={panel} data-readout={isOpen ? "collapse" : "expand"}
                            onClick={() => { setOpen(isOpen ? null : s.id); setFocusId(s.id); }}>
                            {isOpen ? c.hideDetails : c.details}
                          </button>
                        )}
                        {s.links.map((l) => <a key={l.url} className="lnk hit text-[14px] font-semibold" href={l.url}>{l.label}<span aria-hidden="true"> {ext}</span></a>)}
                      </div>
                      {s.stack.length > 0 && (
                        <div id={panel} className="details" data-open={isOpen} inert={!isOpen}>
                          <div className="min-h-0 overflow-hidden">
                            <div className="mt-4 flex flex-col gap-3 rounded-[14px] bg-surface2 p-4">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[12px] font-semibold text-faint">{c.stackLabel}</span>
                                {s.stack.map((sk) => (
                                  <button key={sk} dir="ltr" aria-pressed={tech === sk} data-readout={`tech: ${sk}`} onClick={() => pickTech(sk)}
                                    className={`tab min-h-7 cursor-pointer rounded-md border px-2.5 py-0 font-body text-[12px] ${tech === sk ? "border-accent bg-accent text-accent-ink" : "border-line bg-transparent text-muted"}`}>{sk}</button>
                                ))}
                              </div>
                              {s.lesson && (
                                <p className="m-0 max-w-[70ch] text-[14px] leading-[1.7] text-fg"><span className="font-semibold" style={{ color }}>{c.lessonLabel}</span> <Bidi text={s.lesson} on={ar} /></p>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
