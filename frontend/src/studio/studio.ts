// Puts the studio together and keeps it running: set, floor, figures, giant screen and camera.
// There is one studio for the whole visit. Going from the lobby to a duel is only a camera move.

import { Color, ColorManagement, DoubleSide, InstancedMesh, LinearSRGBColorSpace, Matrix4, MeshBasicMaterial, PlaneGeometry, Quaternion, Scene, Vector3, WebGLRenderer, Euler } from "three";
import { needsOurEmojis } from "../emoji.ts";
import { createCamera } from "./camera.ts";
import { buildFigures } from "./figures.ts";
import { createGiantScreen } from "./screen.ts";
import { buildSet } from "./set.ts";
import { buildTiles } from "./tiles.ts";
import type { Studio, StudioPicture } from "./types.ts";

ColorManagement.enabled = false;        // use exactly the colors we write down

const confettiCount = 160;

export function createStudio(holder: HTMLElement): Studio {

    const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.outputColorSpace = LinearSRGBColorSpace;       // together with ColorManagement: no color changes
    let sharpness = Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(sharpness);
    holder.append(renderer.domElement);

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const anisotropy = renderer.capabilities.getMaxAnisotropy();
    const scene = new Scene();
    const giant = createGiantScreen(anisotropy, calm);
    const set = buildSet(scene, giant.texture, calm);
    const tiles = buildTiles(scene, calm, anisotropy);
    const figures = buildFigures(scene, calm, tiles.heightOf);
    const operator = createCamera(figures, calm);

    const confetti = new InstancedMesh(new PlaneGeometry(0.09, 0.15), new MeshBasicMaterial({ side: DoubleSide }), confettiCount);
    const paper = ["#ffd400", "#ffffff", "#1c7bff", "#a9ccff"];
    for (let i = 0; i < confettiCount; i++) confetti.setColorAt(i, new Color(paper[i % paper.length]));
    confetti.frustumCulled = false;
    confetti.visible = false;
    scene.add(confetti);

    let picture: StudioPicture | null = null;
    let resting = false;
    let pick: ((ownerId: string) => void) | null = null;
    let width = 0;
    let height = 0;
    let lastFrame = performance.now();
    let slowFrames = 0;
    let frames = 0;

    function resize(): void {
        width = holder.clientWidth;
        height = holder.clientHeight;
        renderer.setSize(width, height);
    }
    new ResizeObserver(resize).observe(holder);
    resize();

    // letters are painted once, so paint them again when the fonts have arrived
    document.fonts.load('800 40px "Archivo Variable"').then(() => {
        giant.repaint();
        tiles.redrawText();
        figures.redrawText();
    }, () => {});
    let emojiReady = false;
    function loadEmoji(next: StudioPicture): void {
        const screen = next.screen;
        let emojis = "";
        if (screen.type === "title" && screen.emoji) emojis = "🤔";
        if (screen.type === "question" && screen.question.kind === "emoji") emojis = screen.question.clue ?? "";
        if (emojis === "" || emojiReady || !needsOurEmojis(emojis)) return;
        emojiReady = true;
        document.fonts.load('40px "Game Emoji"', "🤔").then(() => giant.repaint(), () => {});
    }

    const matrix = new Matrix4();
    const turn = new Quaternion();
    const spin = new Euler();
    const spot = new Vector3();
    const one = new Vector3(1, 1, 1);
    function dropConfetti(now: number): void {
        confetti.visible = picture?.shot === "champion" && !calm;
        if (!confetti.visible) return;
        for (let i = 0; i < confettiCount; i++) {
            const time = now / 1000 + i * 0.37;
            const fall = (time * (0.7 + (i % 5) * 0.12)) % 7;
            spot.set(((i * 73) % 100) / 100 * 12 - 6 + Math.sin(time * 1.5 + i) * 0.4, 7 - fall, ((i * 37) % 100) / 100 * 8 - 4);
            turn.setFromEuler(spin.set(time * 2.1, time * 1.3, time));
            confetti.setMatrixAt(i, matrix.compose(spot, turn, one));
        }
        confetti.instanceMatrix.needsUpdate = true;
    }

    function draw(now: number): void {
        requestAnimationFrame(draw);
        const passed = Math.min(80, Math.max(0, now - lastFrame));
        lastFrame = now;
        if (!picture || resting) return;

        // on a slow device: fewer pixels, more frames
        frames++;
        if (passed > 26) slowFrames++;
        if (frames === 90) {
            if (slowFrames > 50 && sharpness > 0.8) {
                sharpness = Math.max(0.8, sharpness * 0.75);
                renderer.setPixelRatio(sharpness);
            }
            frames = 0;
            slowFrames = 0;
        }

        const view = document.querySelector(".view")?.getBoundingClientRect();
        const top = holder.getBoundingClientRect().top;         // not 0 when a phone slid the page up for its keyboard
        const free = view ? { left: view.left, top: view.top - top, width: view.width, height: view.height } : { left: 0, top: 0, width: width, height: height };
        set.update(now, passed);
        tiles.update(now, passed);
        giant.update(now);
        operator.update(now, width, height, free);
        figures.update(now, passed, operator.camera);
        dropConfetti(now);
        renderer.render(scene, operator.camera);
    }
    requestAnimationFrame(draw);

    function show(next: StudioPicture): void {
        picture = next;
        tiles.show(next);
        figures.show(next);
        giant.show(next.screen);
        set.setMood(next.myMove, next.active, next.activeIsMe);
        operator.direct(next);
        loadEmoji(next);
    }

    function ownerAt(event: MouseEvent): string | null {
        const area = renderer.domElement.getBoundingClientRect();
        return tiles.ownerAt((event.clientX - area.left) / area.width * 2 - 1, 1 - (event.clientY - area.top) / area.height * 2, operator.camera);
    }
    renderer.domElement.addEventListener("pointermove", (event) => {
        const owner = event.pointerType === "touch" || !pick ? null : ownerAt(event);
        renderer.domElement.style.cursor = owner ? "pointer" : "";
        tiles.setHovered(owner);
    });
    renderer.domElement.addEventListener("click", (event) => {
        const owner = pick ? ownerAt(event) : null;
        if (owner) pick!(owner);
    });

    return { show: show, rest: (isResting) => { resting = isResting; }, onPick: (callback) => { pick = callback; } };
}
