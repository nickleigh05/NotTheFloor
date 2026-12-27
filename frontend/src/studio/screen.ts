// What is on the giant screen: the logo, the category, and every kind of question. Painted on a canvas that becomes a texture.

import { CanvasTexture } from "three";
import { emojiFont } from "../emoji.ts";
import type { ScreenContent } from "./types.ts";

const width = 1600;
const height = 900;
const zoomMs = 8000;            // a close-up needs this long to pull back
const zoomFrom = 6;
const ink = "#03060f";
const textFont = '"Archivo Variable", Arial, sans-serif';

type Pen = CanvasRenderingContext2D;

const blueWall = ["#1a6dff", "#0a4fc4", "#04205c"];
const goldWall = ["#d9a441", "#8f5d10", "#2e1b02"];      // darker than the yellow that means "your turn"

// The blue tile wall of the show, brighter in the middle
function paintWall(pen: Pen, strength: number, colors: string[] = blueWall): void {
    const glow = pen.createRadialGradient(width / 2, height * 0.45, 60, width / 2, height / 2, width * 0.62);
    glow.addColorStop(0, colors[0]);
    glow.addColorStop(0.55, colors[1]);
    glow.addColorStop(1, colors[2]);
    pen.fillStyle = glow;
    pen.fillRect(0, 0, width, height);
    const size = 200;
    for (let row = 0; row * size < height; row++) {
        for (let column = 0; column * size < width; column++) {
            const shade = ((row * 7 + column * 13 + row * column * 3) % 5) / 5;
            pen.fillStyle = shade > 0.5 ? "rgb(120 180 255 / " + (shade - 0.5) * 0.3 * strength + ")" : "rgb(2 8 30 / " + (0.5 - shade) * 0.5 * strength + ")";
            pen.fillRect(column * size + 3, row * size + 3, size - 6, size - 6);
        }
    }
}

// ____ is drawn as an empty box, 2.6 letters wide
function wordWidth(pen: Pen, word: string, size: number): number {
    return word.split("____").map((part) => pen.measureText(part).width).reduce((sum, part) => sum + part, 0) + (word.includes("____") ? size * 2.4 : 0);
}

function paintWord(pen: Pen, word: string, x: number, y: number, size: number): void {
    const parts = word.split("____");
    pen.fillText(parts[0], x, y);
    if (parts.length === 1) return;
    const boxStart = x + pen.measureText(parts[0]).width + size * 0.08;
    pen.fillRect(boxStart, y + size * 0.3, size * 2.24, size * 0.12);
    pen.fillStyle = "rgb(255 255 255 / 0.22)";
    pen.fillRect(boxStart, y - size * 0.48, size * 2.24, size * 0.78);
    pen.fillStyle = "#ffffff";
    pen.fillText(parts[1], boxStart + size * 2.32, y);
}

type TextStyle = { most: number; weight: number; color: string; align: "center" | "left"; spacing: number };

// Fills the box with text: as big as possible, at most `most` pixels high
function paintText(pen: Pen, text: string, x: number, y: number, boxWidth: number, boxHeight: number, style: TextStyle): void {
    const words = text.split(" ").filter((word) => word !== "");
    let size = style.most;
    let lines: string[] = [];
    let space = 0;
    while (size > 24) {
        pen.font = style.weight + " " + size + "px " + textFont;
        pen.letterSpacing = size * style.spacing + "px";
        space = pen.measureText(" ").width;
        lines = [];
        let used = 0;
        for (const word of words) {
            const wide = wordWidth(pen, word, size);
            if (lines.length > 0 && used + space + wide <= boxWidth) {
                lines[lines.length - 1] += " " + word;
                used += space + wide;
            } else {
                lines.push(word);
                used = wide;
            }
        }
        const widest = Math.max(...words.map((word) => wordWidth(pen, word, size)));
        if (widest <= boxWidth && lines.length * size * 1.16 <= boxHeight) break;
        size *= 0.95;
    }
    pen.textAlign = "left";
    pen.textBaseline = "middle";
    let lineY = y + (boxHeight - lines.length * size * 1.16) / 2 + size * 0.6;
    if (style.align === "left") lineY = y + size * 0.6;
    for (const line of lines) {
        pen.fillStyle = style.color;
        const parts = line.split(" ");
        const total = parts.reduce((sum, word) => sum + wordWidth(pen, word, size), 0) + space * (parts.length - 1);
        let wordX = style.align === "center" ? x + (boxWidth - total) / 2 : x;
        for (const word of parts) {
            paintWord(pen, word, wordX, lineY, size);
            pen.fillStyle = style.color;
            wordX += wordWidth(pen, word, size) + space;
        }
        lineY += size * 1.16;
    }
    pen.letterSpacing = "0px";
}

function paintLogo(pen: Pen): void {
    paintWall(pen, 1);
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.shadowColor = "rgb(2 8 30 / 0.8)";
    pen.shadowBlur = 30;
    pen.shadowOffsetY = 14;
    const metal = pen.createLinearGradient(0, 330, 0, 700);
    metal.addColorStop(0, "#ffffff");
    metal.addColorStop(0.5, "#a9c8ff");
    metal.addColorStop(0.52, "#dcebff");
    metal.addColorStop(1, "#6f9df0");
    pen.fillStyle = metal;
    pen.font = "900 380px " + textFont;
    const squeeze = Math.min(1, 1400 / pen.measureText("FLOOR").width);
    pen.save();
    pen.translate(width / 2, 540);
    pen.scale(squeeze, 1);
    pen.fillText("FLOOR", 0, 0);
    pen.restore();
    pen.fillStyle = "#ffffff";
    pen.font = "800 150px " + textFont;
    pen.fillText("NOT THE", width / 2, 250);
    pen.shadowColor = "transparent";
}

const emojiSize = 160;          // some browsers cut off emojis that are drawn much bigger than this

// Drawn on a small canvas of their own, with room to spare, and then enlarged to fit the screen
function paintEmoji(pen: Pen, text: string, centerY: number, most: number): void {
    const small = document.createElement("canvas");
    const smallPen = small.getContext("2d")!;
    const font = emojiSize + "px " + emojiFont(text);
    smallPen.font = font;
    const textWidth = smallPen.measureText(text).width;
    small.width = Math.ceil(textWidth + emojiSize);
    small.height = emojiSize * 2;
    smallPen.font = font;      // a canvas forgets its font when its size changes
    smallPen.textAlign = "center";
    smallPen.textBaseline = "middle";
    smallPen.fillStyle = ink;
    smallPen.fillText(text, small.width / 2, small.height / 2 + emojiSize * 0.06);

    const scale = Math.min(most / emojiSize, width * 0.86 / textWidth);
    pen.drawImage(small, (width - small.width * scale) / 2, centerY - small.height * scale / 2, small.width * scale, small.height * scale);
}

const recordColors = [["#ffffff", ink], ["#0a5fe0", "#ffffff"], ["#04205c", "#ffffff"], ["#9cc4ff", ink]];

function paintRecord(pen: Pen, clue: string, id: number): void {
    const cut = clue.indexOf(" - ");
    const [paper, letters] = recordColors[id % recordColors.length];
    const size = 780;
    const x = (width - size) / 2 - 90;
    const y = 50;
    pen.fillStyle = ink;                    // the record sticks out of its cover
    pen.beginPath();
    pen.arc(x + size - 40, y + size / 2, size * 0.45, 0, Math.PI * 2);
    pen.fill();
    pen.strokeStyle = "rgb(255 255 255 / 0.14)";
    pen.lineWidth = 3;
    for (let radius = 0.24; radius < 0.44; radius += 0.05) {
        pen.beginPath();
        pen.arc(x + size - 40, y + size / 2, size * radius, 0, Math.PI * 2);
        pen.stroke();
    }
    pen.fillStyle = paper;
    pen.fillRect(x, y, size, size);
    pen.fillStyle = letters;
    pen.fillRect(x, y + size - 160, size, 6);
    const title = clue.slice(cut + 3);
    // the empty box is painted white, so light covers get a dark title strip
    if (letters === ink) {
        pen.fillStyle = "#0a4fc4";
        pen.fillRect(x, y, size, size - 160);
    }
    paintText(pen, title, x + 50, y + 50, size - 100, size - 270, { most: 130, weight: 900, color: "#ffffff", align: "left", spacing: 0 });
    paintText(pen, clue.slice(0, cut), x + 50, y + size - 132, size - 100, 110, { most: 62, weight: 700, color: letters, align: "left", spacing: 0 });
}

type GiantScreen = {
    texture: CanvasTexture;
    show: (content: ScreenContent) => void;
    repaint: () => void;        // when a font has arrived
    update: (now: number) => void;
};

export function createGiantScreen(anisotropy: number, calm: boolean): GiantScreen {

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const pen = canvas.getContext("2d")!;
    const texture = new CanvasTexture(canvas);
    texture.anisotropy = anisotropy;

    let content: ScreenContent = { type: "logo" };
    let photo: HTMLImageElement | null = null;
    let zoomStart = 0;          // 0 = not a close-up

    function paint(): void {
        if (content.type === "logo") {
            paintLogo(pen);
        } else if (content.type === "title") {
            paintWall(pen, 0.6, content.golden ? goldWall : blueWall);
            const soft = content.golden ? "#fff0c9" : "#cfe0ff";
            const top = content.emoji ? 300 : 210;
            if (content.emoji) paintEmoji(pen, "🤔", 215, 170);
            pen.fillStyle = "#ffffff";
            paintText(pen, content.small, 120, content.emoji ? 40 : 60, width - 240, 90, { most: 66, weight: 650, color: soft, align: "center", spacing: 0 });
            paintText(pen, content.big, 90, top, width - 180, 640 - top, { most: 210, weight: 900, color: "#ffffff", align: "center", spacing: 0 });
            if (content.note !== "") paintText(pen, content.note, 120, 650, width - 240, 90, { most: 70, weight: 750, color: soft, align: "center", spacing: 0 });
        } else if (content.type === "wait") {
            paintWall(pen, 0.4);
            if (content.answer !== "") {
                paintText(pen, "The answer was", 120, 90, width - 240, 110, { most: 80, weight: 650, color: "#cfe0ff", align: "center", spacing: 0 });
                paintText(pen, content.answer, 90, 210, width - 180, 400, { most: 210, weight: 900, color: "#ffffff", align: "center", spacing: 0 });
            }
            paintText(pen, "Next one in " + content.seconds, 120, content.answer === "" ? 380 : 650, width - 240, 110, { most: 80, weight: 650, color: "#cfe0ff", align: "center", spacing: 0 });
        } else {
            paintQuestion();
        }
        texture.needsUpdate = true;
    }

    function paintQuestion(): void {
        if (content.type !== "question") return;
        const question = content.question;
        const clue = question.clue ?? "";
        if (question.imageUrl) {
            pen.fillStyle = "#061a4a";
            pen.fillRect(0, 0, width, height);
            if (!photo || !photo.complete || photo.naturalWidth === 0) return;
            const fit = Math.min(width / photo.naturalWidth, height / photo.naturalHeight);
            const wide = photo.naturalWidth * fit;
            const high = photo.naturalHeight * fit;
            pen.fillStyle = "#ffffff";          // some photos are see-through
            pen.fillRect((width - wide) / 2, (height - high) / 2, wide, high);
            pen.drawImage(photo, (width - wide) / 2, (height - high) / 2, wide, high);
            return;
        }
        if (question.kind === "emoji") {
            pen.fillStyle = "#ffffff";
            pen.fillRect(0, 0, width, height);
            paintEmoji(pen, clue, height * 0.43, 330);
            return;
        }
        paintWall(pen, 0.4);
        if (content.isAlbum) return paintRecord(pen, clue, question.id);
        const letters = question.kind === "scramble" || question.kind === "vowels";
        paintText(pen, clue, 90, 50, width - 180, 660, { most: clue.length <= 3 ? 460 : letters ? 230 : 170, weight: 850, color: "#ffffff", align: "center", spacing: letters ? 0.1 : 0 });
    }

    function show(next: ScreenContent): void {
        if (JSON.stringify(next) === JSON.stringify(content)) return;
        const before = content;
        content = next;
        const url = next.type === "question" ? next.question.imageUrl : null;
        if (next.type !== "question" || before.type !== "question" || before.question.id !== next.question.id) {
            photo = null;
            zoomStart = 0;
            if (url) {
                const loading = new Image();
                photo = loading;
                loading.onload = () => {
                    if (photo !== loading) return;
                    if (next.type === "question" && next.question.kind === "closeup") zoomStart = performance.now();
                    update(performance.now());
                    paint();
                };
                // the clock runs, so a photo that got lost on a bad connection is asked for again
                loading.onerror = () => window.setTimeout(() => { if (photo === loading) loading.src = url; }, 1000);
                loading.src = url;
            }
        }
        update(performance.now());
        paint();
    }

    // a close-up is the same picture, we only show a smaller part of it
    function update(now: number): void {
        let zoom = 1;
        if (zoomStart > 0) {
            let part = Math.min(1, (now - zoomStart) / zoomMs);
            if (calm) part = Math.floor(part * 5) / 5;      // the zoom is the question itself, so it stays, in a few still steps
            zoom = zoomFrom + (1 - zoomFrom) * part;
        }
        texture.repeat.set(1 / zoom, 1 / zoom);
        texture.offset.set((1 - 1 / zoom) / 2, (1 - 1 / zoom) / 2);
    }

    paint();
    return { texture: texture, show: show, repaint: paint, update: update };
}
