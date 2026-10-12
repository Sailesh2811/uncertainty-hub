import "./lab-chrome.css";

/**
 * The one piece of Quantum Codebook chrome inside a hardware lab. Each lab is
 * a separate page (see vite.config.js for why), so this is the reader's way
 * back to the site: a plain link, a full navigation, never a router Link.
 */
export function LabMasthead({ title, blurb }: { title: string; blurb: string }) {
  return (
    <header className="masthead lab-masthead surface">
      <a className="lab-home" href="/labs">
        <span aria-hidden="true">←</span> Hardware Labs
      </a>
      <h1>{title}</h1>
      <div className="rule" aria-hidden="true" />
      <p>{blurb}</p>
    </header>
  );
}
