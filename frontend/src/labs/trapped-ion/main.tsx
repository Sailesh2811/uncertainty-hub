import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { applyLaserTokens } from "./data/lasers";
import "./styles/base.css";

// Laser colours are defined once in data and published as CSS variables.
applyLaserTokens();

const container = document.getElementById("root");
if (!container) throw new Error("#root missing from index.html");

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
