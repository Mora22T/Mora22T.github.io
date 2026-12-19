import { useEffect, useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { content } from "./content";
import { Bidi } from "./Bidi";
import { Roadmap } from "./Roadmap";
import { Skills } from "./Skills";

const EMAIL = "omartarekabdelazim@gmail.com";
const GITHUB = "https://github.com/Mora22T";
const LINKEDIN = "https://www.linkedin.com/in/omar-tarek-amer/";
const SECTIONS = ["roadmap", "projects", "skills", "contact"] as const;

type Theme = "dark" | "light";
type Lang = "en" | "ar";

const h2 = "m-0 font-head text-[clamp(30px,5vw,46px)] font-semibold tracking-(--ls) text-fg text-balance";
const section = "relative z-1 mx-auto max-w-[1200px] px-5 scroll-mt-20";
const btn = "btn inline-flex min-h-12 items-center rounded-xl px-6 font-semibold";

const stored = <T extends string>(key: string, ok: readonly T[], fallback: T): T => {
  try { const v = localStorage.getItem(key) as T | null; return v && ok.includes(v) ? v : fallback; } catch { return fallback; }
};
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// What the cursor readout shows over a link or button: where it goes, or what it does.
function readout(el: Element) {
  const explicit = el.getAttribute("data-readout") ?? el.getAttribute("aria-label");
  if (explicit) return explicit;
  const href = el.getAttribute("href");
  if (!href) return el.textContent?.trim() ?? "";
  if (href.startsWith("mailto:")) return "mailto";
  if (href.startsWith("#")) return href;
  const u = new URL(href);
  const first = u.pathname.split("/")[1];
  return u.host.replace(/^www\./, "") + (first ? "/" + first : "");
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => stored("theme", ["dark", "light"], matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"));
  const [lang, setLang] = useState<Lang>(() => stored("lang", ["en", "ar"], navigator.languages?.some((l) => l.startsWith("ar")) ? "ar" : "en"));
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState<string>("");
  const [w, setW] = useState(0);
  const [cur, setCur] = useState(false);
  const xhair = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLSpanElement>(null);
  const pointer = useRef({ x: 0, y: 0, target: null as Element | null, frame: 0 });

  const dark = theme === "dark";
  const ar = lang === "ar";
  const t = content(ar);
  const { c, words, stats, ticker, featured, more, ext } = t;


  // Rotating hero words: stop under reduced motion and while the tab is hidden.
  useEffect(() => {
    if (reducedMotion()) return;
    const id = setInterval(() => { if (!document.hidden) setW((x) => (x + 1) % 4); }, 2400);
    return () => clearInterval(id);
  }, []);

  // Keep <html> in sync: lang/dir for assistive tech and translation, color-scheme + theme-color for browser chrome.
  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = ar ? "rtl" : "ltr";
    root.style.colorScheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0b0b0d" : "#f6f3ec");
    try { localStorage.setItem("theme", theme); localStorage.setItem("lang", lang); } catch { /* private mode */ }
  }, [theme, lang, ar, dark]);

  // Highlight the nav link of the section in view.
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
    }, { rootMargin: "-40% 0px -55% 0px" });
    SECTIONS.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);

  // Mobile menu closes on Escape.
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [menu]);

  // Cursor: one write per frame; the readout also refreshes on scroll so page coordinates stay true.
  const paint = () => {
    const p = pointer.current;
    p.frame = 0;
    if (!xhair.current || !tag.current) return;
    xhair.current.style.transform = `translate(${p.x}px,${p.y}px)`;
    const hit = p.target?.closest?.("a,button") ?? null;
    xhair.current.classList.toggle("hot", !!hit);
    tag.current.textContent = hit ? readout(hit) : `x ${Math.round(p.x + scrollX)}  y ${Math.round(p.y + scrollY)}`;
  };
  const schedule = () => { if (!pointer.current.frame) pointer.current.frame = requestAnimationFrame(paint); };
  useEffect(() => {
    if (!cur) return;
    const onScroll = () => { pointer.current.target = document.elementFromPoint(pointer.current.x, pointer.current.y); schedule(); };
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, [cur]);
  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    Object.assign(pointer.current, { x: e.clientX, y: e.clientY, target: e.target as Element });
    schedule();
    if (!cur) setCur(true);
  };

  // Circular reveal from the toggle button.
  const toggleTheme = (e: MouseEvent<HTMLButtonElement>) => {
    const next = dark ? "light" : "dark";
    if (!document.startViewTransition || reducedMotion()) return setTheme(next);
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(() => flushSync(() => setTheme(next)));
    vt.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 600, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" },
      );
    }).catch(() => {});
  };
  const toggleLang = () => { setLang(ar ? "en" : "ar"); setW(0); };

  const navLinks = [["roadmap", c.navRoad], ["projects", c.navProj], ["skills", c.navSkills], ["contact", c.navContact]] as const;
  const Ext = () => <span aria-hidden="true"> {ext}</span>;

  return (
    <div
      className={`page relative min-h-screen overflow-x-clip bg-bg font-body text-fg ${cur ? "cur" : ""}`}
      data-theme={theme} dir={ar ? "rtl" : "ltr"} lang={lang}
      onMouseMove={onMove} onMouseLeave={() => setCur(false)}
    >
      <a href="#main" className="skip">{c.skip}</a>

      <header className="sticky top-0 z-10 border-b border-line bg-nav backdrop-blur-[14px]">
        <nav className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 py-3 pr-[max(20px,env(safe-area-inset-right))] pl-[max(20px,env(safe-area-inset-left))]">
          <a href="#top" dir="ltr" className="hit font-grotesk text-[20px] font-semibold text-fg max-[340px]:text-[17px]" data-readout="#top">omar<span className="text-accent">.</span>amer</a>
          <div className="flex items-center gap-x-5">
            <ul className="m-0 hidden list-none items-center gap-x-5 p-0 text-[15px] md:flex">
              {navLinks.map(([id, label]) => (
                <li key={id}><a className={`lnk hit ${active === id ? "text-fg" : "text-muted"}`} href={`#${id}`} aria-current={active === id ? "true" : undefined}>{label}</a></li>
              ))}
            </ul>
            <div className="flex items-center gap-1.5 max-[340px]:gap-1 sm:gap-2">
              <button className="tog h-10 cursor-pointer rounded-full border border-line bg-surface px-3 py-0 max-[340px]:h-9 max-[340px]:px-2.5 sm:px-4 font-inter text-[13px] font-semibold text-fg"
                lang={c.langBtnLang} aria-label={c.langBtn} data-readout={`lang: ${c.langBtnLang}`} onClick={toggleLang}>
                <span className="max-[340px]:hidden">{c.langBtn}</span><span className="hidden max-[340px]:inline">{c.langBtnShort}</span>
              </button>
              <button className="tog grid size-10 max-[340px]:size-9 cursor-pointer place-items-center rounded-full border border-line bg-surface p-0 text-fg"
                onClick={toggleTheme} aria-label={dark ? c.toLight : c.toDark}>
                <svg className="ico [grid-area:1/1]" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"
                  style={{ opacity: dark ? 1 : 0, transform: dark ? "none" : "rotate(-90deg) scale(.6)" }}>
                  <circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                </svg>
                <svg className="ico [grid-area:1/1]" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
                  style={{ opacity: dark ? 0 : 1, transform: dark ? "rotate(90deg) scale(.6)" : "none" }}>
                  <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
                </svg>
              </button>
              <button className="tog grid size-10 max-[340px]:size-9 cursor-pointer place-items-center rounded-full border border-line bg-surface p-0 text-fg md:hidden"
                aria-expanded={menu} aria-controls="mobile-menu" aria-label={menu ? c.closeMenu : c.menu} onClick={() => setMenu(!menu)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  {menu ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
                </svg>
              </button>
            </div>
          </div>
        </nav>
        {menu && (
          <ul id="mobile-menu" className="menu absolute inset-x-0 top-full m-0 list-none border-y border-line bg-bg px-5 py-2 md:hidden">
            {navLinks.map(([id, label]) => (
              <li key={id}>
                <a className={`flex min-h-12 items-center text-[17px] ${active === id ? "text-fg" : "text-muted"}`} href={`#${id}`}
                  aria-current={active === id ? "true" : undefined}
                  onClick={() => requestAnimationFrame(() => setMenu(false))}>{label}</a>
              </li>
            ))}
          </ul>
        )}
      </header>

      <main id="main">
        <section id="top" className={`${section} flex flex-col gap-6 pt-[clamp(48px,11vw,110px)] pb-[clamp(40px,6vw,64px)]`}>
          <p className="rise m-0 font-mono text-[15px] text-accent [animation-delay:.05s]">{c.hello}<span className="caret" aria-hidden="true">_</span></p>
          <h1 className="rise m-0 font-head text-[clamp(40px,9vw,96px)] leading-[1.04] font-semibold tracking-(--ls) text-fg [animation-delay:.1s]">{c.name}</h1>
          <p className="rise m-0 font-head text-[clamp(20px,3.4vw,36px)] font-medium text-muted [animation-delay:.15s]">
            {c.build}{" "}
            <span className="inline-grid align-bottom text-accent">
              {words.map((text, i) => (
                <span key={text} className="word" aria-hidden={i !== w}
                  style={{ opacity: i === w ? 1 : 0, transform: i === w ? "none" : "translateY(14px)" }}>{text}</span>
              ))}
            </span>
          </p>
          <p className="rise m-0 max-w-[680px] text-[clamp(16px,2.2vw,18px)] leading-[1.75] text-faint text-pretty [animation-delay:.2s]"><Bidi text={c.intro} on={ar} /></p>
          <div className="rise mt-2 flex flex-wrap gap-3 [animation-delay:.25s]">
            <a className={`${btn} btn-primary bg-accent text-accent-ink`} href={GITHUB}>{c.btnGh}</a>
            <a className={`${btn} border border-line bg-surface text-fg`} href={`mailto:${EMAIL}`}>{c.btnMail}</a>
          </div>
          <ul className="rise m-0 mt-10 grid list-none grid-cols-2 gap-3 p-0 sm:gap-4 lg:grid-cols-4 [animation-delay:.3s]">
            {stats.map((s) => (
              <li key={s.l} className="card rounded-2xl border border-line bg-surface p-4 sm:p-6">
                <p className="m-0 font-head text-[clamp(22px,4.4vw,32px)] leading-tight font-semibold whitespace-nowrap text-fg tabular-nums">{s.n}</p>
                <p className="mt-2 mb-0 text-[14px] leading-snug text-faint">{s.l}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="marq-wrap relative z-1 overflow-hidden border-y border-line bg-surface py-[18px]" dir="ltr" aria-hidden="true">
          <div className="marq">
            {ticker.map((k, i) => (
              <span key={i} className="inline-flex items-center gap-7 pr-7 font-grotesk text-[20px] font-semibold whitespace-nowrap text-muted">
                {k}<span className="text-accent">✦</span>
              </span>
            ))}
          </div>
        </div>

        <Roadmap t={t} ar={ar} />

        <section id="projects" aria-labelledby="projects-title" className={`${section} py-[clamp(48px,7vw,80px)]`}>
          <h2 id="projects-title" className={h2}>{c.projTitle}</h2>
          <div className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(min(440px,100%),1fr))] gap-5">
            {featured.map((p) => (
              <article key={p.title} className="card reveal flex flex-col gap-3 rounded-[22px] border border-line bg-surface p-[clamp(20px,4vw,28px)]">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                  <span className="font-mono text-[12px] text-project"><Bidi text={p.label} on={ar} /></span>
                  <span className="font-code text-[12px] text-faint">{p.date}</span>
                </div>
                <h3 className="m-0 font-head text-[24px] font-semibold text-fg text-balance">{p.title}</h3>
                <p className="m-0 max-w-[70ch] text-[15px] leading-[1.75] text-muted text-pretty"><Bidi text={p.text} on={ar} /></p>
                <p className="m-0 rounded-xl bg-surface2 px-4 py-3 text-[14px] leading-[1.6] text-fg tabular-nums"><Bidi text={p.result} on={ar} /></p>
                <div className="flex flex-wrap gap-2">
                  {p.tags.map((tg) => <span key={tg} dir="ltr" className="rounded-md bg-surface2 px-2 py-1 text-[12px] text-muted">{tg}</span>)}
                </div>
                <div className="mt-auto flex flex-wrap gap-4 pt-2">
                  {p.links.map((l) => <a key={l.url} className="lnk hit text-[14px] font-semibold" href={l.url}>{l.label}<Ext /></a>)}
                </div>
              </article>
            ))}
          </div>
          <h3 className="mt-16 mb-0 font-head text-[24px] font-semibold text-fg">{c.moreTitle}</h3>
          <ul className="m-0 mt-4 flex list-none flex-col border-t border-line p-0">
            {more.map((m) => (
              <li key={m.url} className="reveal border-b border-line">
                <a className="row flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 px-1 py-5 text-fg" href={m.url}>
                  <span className="min-w-0 flex-[1_1_260px]">
                    <span className="lnk font-head text-[18px] font-semibold text-fg">{m.title}<Ext /></span>
                    <span className="mt-1 block text-[14px] leading-[1.65] text-faint text-pretty"><Bidi text={m.text} on={ar} /></span>
                  </span>
                  <span dir="ltr" className="font-code text-[13px] text-muted">{m.stack}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <Skills t={t} />

        <section id="contact" aria-labelledby="contact-title" className={`${section} pt-[clamp(56px,8vw,96px)]`}>
          <div className="reveal flex flex-col gap-6 rounded-[28px] border border-line bg-surface px-[clamp(20px,5vw,48px)] py-[clamp(28px,5vw,52px)]">
            <h2 id="contact-title" className="m-0 max-w-[24ch] font-head text-[clamp(26px,4.5vw,42px)] leading-[1.25] font-semibold tracking-(--ls) text-fg text-balance">{c.contactTitle}</h2>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <a className="btn btn-primary box-border inline-flex min-h-12 max-w-full items-center rounded-xl bg-accent px-5 py-3 text-[15px] font-semibold wrap-anywhere text-accent-ink"
                href={`mailto:${EMAIL}`} dir="ltr">{EMAIL}</a>
              <a className="lnk hit text-[15px] font-semibold" href={GITHUB}>GitHub<Ext /></a>
              <a className="lnk hit text-[15px] font-semibold" href={LINKEDIN}>LinkedIn<Ext /></a>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-1 mx-auto max-w-[1200px] px-5 pt-8 pb-[max(48px,env(safe-area-inset-bottom))]">
        <p className="m-0 text-[13px] text-faint">{c.footer}</p>
      </footer>

      <div ref={xhair} className="xhair" aria-hidden="true"><span ref={tag} className="xhair-tag" dir="ltr" /></div>
    </div>
  );
}
