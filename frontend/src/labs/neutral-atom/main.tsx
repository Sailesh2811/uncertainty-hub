import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { gateLab } from "../shared/labGate";
import { applyLaserTokens } from "./data/lasers";
import { applyLabTheme } from "../shared/labTheme";
import "./styles/base.css";

// The site's light or dark choice, on <html> before anything paints.
applyLabTheme();

// Laser colours are defined once in data and published as CSS variables.
applyLaserTokens();

const container = document.getElementById("root");
if (!container) throw new Error("#root missing from index.html");

// Pro, or bought with credits (0017): the lab boots only once the API says so.
void gateLab("neutral-atom", container).then((open) => {
  if (!open) return;
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
