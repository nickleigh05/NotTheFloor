import { createRoot } from "react-dom/client";
import "@fontsource-variable/archivo/wdth.css";
import "./style.css";
import { unlockAnnouncer } from "./announcer.ts";
import { App } from "./App.tsx";
import { resumeSession } from "./connection.ts";
import { ErrorPage } from "./ErrorPage.tsx";
import { isMuted, unlockSound } from "./sound.ts";

// The part of the page you can really see. When the keyboard opens an iPhone does not make the page smaller:
// it covers the bottom and slides the page up. So we follow both the height and how far it slid.
function measureScreen(): void {
    const visible = window.visualViewport;
    if (visible && visible.scale > 1.05) return;       // someone is zooming in with two fingers
    const height = visible?.height ?? window.innerHeight;
    const page = document.documentElement;
    page.style.setProperty("--screen", height + "px");
    page.style.setProperty("--slid", (visible?.offsetTop ?? 0) + "px");
    page.classList.toggle("short", height < 520);       // keyboard open, or a phone on its side
    if (window.scrollY !== 0) window.scrollTo(0, 0);
}
measureScreen();
window.visualViewport?.addEventListener("resize", measureScreen);
window.visualViewport?.addEventListener("scroll", measureScreen);
window.addEventListener("scroll", measureScreen);
window.addEventListener("orientationchange", measureScreen);

// Phones only allow sound that was started by a tap
window.addEventListener("pointerup", () => {
    unlockSound();
    if (!isMuted()) unlockAnnouncer();
});

resumeSession();
createRoot(document.getElementById("root")!).render(<ErrorPage><App /></ErrorPage>);
