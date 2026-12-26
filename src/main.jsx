import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./styles/catalog-admin.css";
import "./shop.css";
import App from "./App";

const root = document.getElementById("root");
document.querySelectorAll("[data-prerender-head]").forEach((element) => element.remove());

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
