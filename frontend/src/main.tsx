import { createRoot } from "react-dom/client";
import "@fontsource-variable/archivo/wdth.css";
import "./style.css";
import { App } from "./App.tsx";
import { resumeSession } from "./connection.ts";

// Height that is really visible. On iPhones only this shrinks when the keyboard opens.
function measureScreen(): void {
    const height = window.visualViewport?.height ?? window.innerHeight;
    document.documentElement.style.setProperty("--screen", height + "px");
}
measureScreen();
window.visualViewport?.addEventListener("resize", measureScreen);

resumeSession();
createRoot(document.getElementById("root")!).render(<App />);
