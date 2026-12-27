// Which font emojis are drawn with. Nearly every device has its own emojis. Ours are a download of 5.8 MB,
// so they are only for a device without any, or one that is too old for an emoji in the question.

const ownEmojis = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
const newest = /[\u{1FA70}-\u{1FAFF}\u{1F972}\u{1F977}-\u{1F979}]/gu;       // mostly from 2020 and later
const size = 32;

const known = new Map<string, boolean>();       // emoji -> can this device draw it?

// Draws it in black. A real emoji still has colors, the box you get for an unknown one doesn't
function canDraw(emoji: string): boolean {
    const before = known.get(emoji);
    if (before !== undefined) return before;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const pen = canvas.getContext("2d", { willReadFrequently: true })!;
    pen.font = size * 0.7 + "px " + ownEmojis;
    pen.textBaseline = "middle";
    pen.fillText(emoji, 0, size / 2);
    const pixels = pen.getImageData(0, 0, size, size).data;
    let hasColor = false;
    for (let i = 0; i < pixels.length; i += 4) {
        const difference = Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) - Math.min(pixels[i], pixels[i + 1], pixels[i + 2]);
        if (pixels[i + 3] > 200 && difference > 12) hasColor = true;
    }
    known.set(emoji, hasColor);
    return hasColor;
}

// Windows has no flags and shows the two letters of the country. That is readable, so it is no reason to download anything
export function needsOurEmojis(text: string): boolean {
    return !canDraw("🤔") || (text.match(newest) ?? []).some((emoji) => !canDraw(emoji));
}

export function emojiFont(text: string): string {
    return needsOurEmojis(text) ? '"Game Emoji", ' + ownEmojis : ownEmojis;
}
