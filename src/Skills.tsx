import { useEffect, useRef, type CSSProperties } from "react";
import type { content } from "./content";

type T = ReturnType<typeof content>;

// "Arabic (native)" -> ["Arabic", "native"], so the level can sit on its own column.
const split = (s: string) => s.match(/^(.*?)\s*\((.*)\)$/)?.slice(1) ?? [s, ""];

export function Skills({ t }: { t: T }) {
  const { c, skills } = t;
  const [atWork, inProjects, spoken] = skills;
  const root = useRef<HTMLElement>(null);

  // One entrance: chips settle in once, the first time the section scrolls into view.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.dataset.in = "true"; io.disconnect(); } }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const chips = (items: string[], primary: boolean, offset = 0) => (
    <ul className="m-0 mt-5 flex list-none flex-wrap gap-2 p-0">
      {items.map((s, i) => (
        <li key={s} dir="ltr" className={`chip inline-flex items-center rounded-xl border border-line font-grotesk font-medium ${primary ? "min-h-11 bg-bg px-4 text-[16px] text-fg" : "min-h-10 px-3.5 text-[15px] text-muted"}`}
          style={{ "--d": `${(offset + i) * 20}ms` } as CSSProperties}>{s}</li>
      ))}
    </ul>
  );
  const card = "rounded-[20px] border border-line bg-surface p-6 sm:p-8";
  const title = "m-0 font-head text-[20px] font-semibold text-fg";

  return (
    <section ref={root} id="skills" aria-labelledby="skills-title" data-in="false"
      className="skills relative z-1 mx-auto max-w-[1200px] scroll-mt-20 px-5 py-[clamp(48px,7vw,80px)]">
      <h2 id="skills-title" className="m-0 font-head text-[clamp(30px,5vw,46px)] font-semibold tracking-(--ls) text-balance text-fg">{c.skillsTitle}</h2>

      <div className="mt-8 grid gap-5 md:grid-cols-[1.4fr_1fr]">
        <div className={`${card} md:col-span-2`}>
          <h3 className={title}>{atWork.title}</h3>
          {chips(atWork.items, true)}
        </div>

        <div className={card}>
          <h3 className={title}>{inProjects.title}</h3>
          {chips(inProjects.items, false, atWork.items.length)}
        </div>

        <div className={card}>
          <h3 className={title}>{spoken.title}</h3>
          <ul className="m-0 mt-4 list-none p-0">
            {spoken.items.map((l, i) => {
              const [name, level] = split(l);
              return (
                <li key={l} className="chip flex items-baseline justify-between gap-4 border-b border-line py-3 last:border-b-0 last:pb-0"
                  style={{ "--d": `${(atWork.items.length + inProjects.items.length + i) * 20}ms` } as CSSProperties}>
                  <span className="text-[16px] font-medium text-fg">{name}</span>
                  <span className="text-[14px] text-faint">{level}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
