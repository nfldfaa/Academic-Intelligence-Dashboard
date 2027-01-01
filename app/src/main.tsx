import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import "@fontsource-variable/outfit";
import "./index.css";
import "./dash.css";
import "./sinau-skin.css";
import { DataProvider, ThemeProvider } from "./lib";
import { SafeRoutes, ScrollTop } from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <DataProvider>
        <HashRouter>
          <ScrollTop />
          <SafeRoutes />
        </HashRouter>
      </DataProvider>
    </ThemeProvider>
  </StrictMode>,
);
