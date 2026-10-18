import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { applyLaserTokens } from "./data/lasers";
import { applyLabTheme } from "../shared/labTheme";
import "./styles/base.css";

// The site's light or dark choice, on <html> before anything paints.
applyLabTheme();

// Laser colours are defined once in data and published as CSS variables.
applyLaserTokens();

const container = document.getElementById("root");
if (!container) throw new Error("#root missing from index.html");

// No check here: the API served this page only to a browser holding this
// lab's pass (backend/app/routes/labs.py, src/lib/labSession.js).
createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
