import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import App from "./App";
import { ContentProvider } from "./lib/content";
import "./index.css";

// A deployed site uses clean URLs (/admin/login, /events/slug) via the SPA rewrite in vercel.json.
// When the built file is opened directly as a static *.html file (no server rewrites), fall back to hash routing.
const Router = /\.html?$/i.test(window.location.pathname) || window.location.protocol === "file:" ? HashRouter : BrowserRouter;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Router>
      <ContentProvider>
        <App />
      </ContentProvider>
    </Router>
  </StrictMode>,
);
