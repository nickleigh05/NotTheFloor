import { createRoot } from "react-dom/client";
import "@fontsource-variable/archivo/wdth.css";
import "./style.css";
import { App } from "./App.tsx";
import { resumeSession } from "./connection.ts";
import { unlockSound } from "./sound.ts";

// Height that is really visible. On iPhones only this shrinks when the keyboard opens.
function measureScreen(): void {
    const visible = window.visualViewport;
    if (visible && visible.scale > 1.01) return;        // zoomed in with two fingers, that is not a smaller screen
    document.documentElement.style.setProperty("--screen", (visible?.height ?? window.innerHeight) + "px");
    // iPhones also push the page up to show the text box, so follow along or the top of the game is gone
    document.documentElement.style.setProperty("--screen-top", (visible?.offsetTop ?? 0) + "px");
}
measureScreen();
window.visualViewport?.addEventListener("resize", measureScreen);
window.visualViewport?.addEventListener("scroll", measureScreen);
window.addEventListener("orientationchange", measureScreen);

// Phones only allow sound that was started by a tap
window.addEventListener("pointerup", unlockSound);

resumeSession();
createRoot(document.getElementById("root")!).render(<App />);
