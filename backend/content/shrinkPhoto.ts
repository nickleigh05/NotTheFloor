// Makes photos small, so nobody loses seconds of their clock waiting for one. Uses ImageMagick (the program `magick`).

import { spawn } from "node:child_process";

// Gives back a WebP photo of at most 500 pixels, or null if that isn't smaller or ImageMagick isn't installed
export function shrinkPhoto(photo: Buffer): Promise<Buffer | null> {
    return new Promise((resolve) => {
        // "-[0]" = only the first picture of an animated GIF, the game never showed more than that one
        const magick = spawn("magick", ["-[0]", "-auto-orient", "-strip", "-resize", "500x500>", "-quality", "80", "webp:-"]);
        const pieces: Buffer[] = [];
        magick.stdout.on("data", (piece: Buffer) => pieces.push(piece));
        magick.stdin.on("error", () => {});         // "close" or "error" below tells us what happened
        magick.on("error", () => resolve(null));
        magick.on("close", (code) => {
            const small = Buffer.concat(pieces);
            resolve(code === 0 && small.length > 0 && small.length < photo.length ? small : null);
        });
        magick.stdin.end(photo);
    });
}
