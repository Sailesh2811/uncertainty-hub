import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { currentMode, toggleMode } from "../../lib/themeMode.js";
import { onLabThemeChange, type LabMode } from "./labTheme";
import "./lab-chrome.css";

/**
 * The one piece of Quantum Codebook chrome inside a hardware lab. Each lab is
 * a separate page (see vite.config.js for why), so this is the reader's way
 * back to the site: a plain link, a full navigation, never a router Link.
 * It also carries the light and dark toggle, the same control as the site's
 * header and stored under the same key.
 */
export function LabMasthead({ title, blurb }: { title: string; blurb: string }) {
  const ref = useRef<HTMLElement | null>(null);
  // Sheets that open from the top (help, menus) start below the masthead's
  // measured bottom edge, `--masthead-bottom` on .app, rather than a guessed
  // offset: the masthead changes height with the breakpoint and the font.
  useLayoutEffect(() => {
    const header = ref.current;
    const app = header?.closest<HTMLElement>(".app");
    if (!header || !app) return;
    const write = () => {
      const bottom = header.getBoundingClientRect().bottom - app.getBoundingClientRect().top;
      app.style.setProperty("--masthead-bottom", `${Math.ceil(bottom)}px`);
    };
    write();
    const observer = new ResizeObserver(write);
    observer.observe(header);
    observer.observe(app);
    return () => observer.disconnect();
  }, []);
  return (
    <header className="masthead lab-masthead surface" ref={ref}>
      <div className="lab-masthead-top">
        <a className="lab-home" href="/labs">
          <span aria-hidden="true">←</span> Hardware Labs
        </a>
        <LabThemeToggle />
      </div>
      <h1>{title}</h1>
      <div className="rule" aria-hidden="true" />
      <p>{blurb}</p>
    </header>
  );
}

/** Light and dark, through lib/themeMode.js, so the site and the labs agree. */
export function LabThemeToggle() {
  const [mode, setMode] = useState<LabMode>(() => (currentMode() === "dark" ? "dark" : "light"));
  useEffect(() => onLabThemeChange(setMode), []);
  const dark = mode === "dark";
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  return (
    <button type="button" className="lab-theme" onClick={() => toggleMode()} aria-label={label} title={label}>
      {dark ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
    </button>
  );
}
