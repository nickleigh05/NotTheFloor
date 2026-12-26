// Downloads one freely licensed photo per picture question from Wikipedia.
// Run with `npm run images`. Photos already downloaded are skipped.
//
// Files get random names on purpose: a file called "golden_retriever.jpg" would give away the answer.

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { join } from "node:path";
import { pictureCategories } from "./pictureCategories.ts";
import { extraRounds } from "./extraRounds.ts";
import { parsePictureLine } from "./parse.ts";
import { shrinkPhoto } from "./shrinkPhoto.ts";

type ImageRecord = { file: string; credit: string; source: string };

const imageFolder = join(import.meta.dirname, "images");
const manifestPath = join(import.meta.dirname, "images.json");
const apiUrl = "https://en.wikipedia.org/w/api.php";
const requestHeaders = { "User-Agent": "trivia-image-downloader/1.0" };

mkdirSync(imageFolder, { recursive: true });
const manifest: Record<string, ImageRecord> = existsSync(manifestPath)
    ? JSON.parse(readFileSync(manifestPath, "utf8"))
    : {};

function wait(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

// Wikimedia answers 429 when we go too fast, so back off and try again
async function politeFetch(url: string): Promise<Response> {
    for (let attempt = 1; attempt <= 6; attempt++) {
        const response = await fetch(url, { headers: requestHeaders });
        if (response.ok) {
            return response;
        }
        if (response.status !== 429 && response.status < 500) {
            throw new Error("HTTP " + response.status);
        }
        await wait(attempt * 5000);
    }
    throw new Error("gave up after 6 tries");
}

// The parts of Wikipedia's reply that we use
type Rename = { from: string; to: string };
type ImageInfo = {
    thumburl: string;
    descriptionurl: string;
    extmetadata: { Artist?: { value: string }; LicenseShortName?: { value: string } };
};
type WikiPage = {
    title: string;
    pageimage: string;
    thumbnail?: { source: string };
    imagerepository?: string;
    imageinfo?: ImageInfo[];
};
type WikiQuery = { normalized?: Rename[]; redirects?: Rename[]; pages: WikiPage[] };

async function askWikipedia(params: Record<string, string>): Promise<WikiQuery> {
    const query = new URLSearchParams(params);
    query.set("action", "query");
    query.set("format", "json");
    query.set("formatversion", "2");
    query.set("redirects", "1");
    const response = await politeFetch(apiUrl + "?" + query.toString());
    const reply = await response.json() as { query: WikiQuery };
    return reply.query;
}

function stripHtml(text: string): string {
    return text.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

type Found = { page: string; imageName: string; thumbnail: string };

// Wikipedia may rename what we asked for ("Hippo" -> "Hippopotamus"). Follow the renames it reports.
function followRenames(title: string, query: WikiQuery): string {
    let current = title;
    for (const list of [query.normalized ?? [], query.redirects ?? []]) {
        for (let step = 0; step < 3; step++) {
            const rename = list.find((entry) => entry.from === current);
            if (!rename) break;
            current = rename.to;
        }
    }
    return current;
}

// "File:Apple logo black.svg" asks for exactly that file. Only from Wikimedia Commons, where everything is free to use.
async function findFiles(files: string[]): Promise<Found[]> {
    const query = await askWikipedia({ titles: files.join("|"), prop: "imageinfo", iiprop: "url", iiurlwidth: "500" });
    const found: Found[] = [];
    for (const file of files) {
        const info = query.pages.find((entry) => entry.title === followRenames(file, query));
        if (info?.imageinfo && info.imagerepository === "shared") {
            found.push({ page: file, imageName: file.slice("File:".length), thumbnail: info.imageinfo[0].thumburl });
        }
    }
    return found;
}

// Looks up to 50 pages at once
async function findPhotos(pages: string[]): Promise<Found[]> {
    const query = await askWikipedia({
        titles: pages.join("|"), prop: "pageimages", piprop: "thumbnail|name",
        pithumbsize: "500", pilicense: "free", pilimit: "50",
    });
    const found: Found[] = [];
    for (const page of pages) {
        const title = followRenames(page, query);
        const info = query.pages.find((entry) => entry.title === title);
        if (info && info.thumbnail) {
            found.push({ page: page, imageName: info.pageimage, thumbnail: info.thumbnail.source });
        }
    }
    return found;
}

// Who took each photo and under which license. Also 50 at once.
async function findCredits(found: Found[]): Promise<Map<string, { credit: string; source: string }>> {
    const query = await askWikipedia({
        titles: found.map((entry) => "File:" + entry.imageName).join("|"),
        prop: "imageinfo", iiprop: "url|extmetadata", iiextmetadatafilter: "Artist|LicenseShortName",
    });
    const credits = new Map<string, { credit: string; source: string }>();
    for (const entry of found) {
        const title = followRenames("File:" + entry.imageName, query);
        const file = query.pages.find((candidate) => candidate.title === title);
        const info = file?.imageinfo?.[0];
        if (!info) continue;
        const artist = stripHtml(info.extmetadata.Artist?.value ?? "Unknown").slice(0, 120);
        const license = info.extmetadata.LicenseShortName?.value ?? "see source";
        credits.set(entry.page, { credit: artist + " (" + license + ")", source: info.descriptionurl });
    }
    return credits;
}

async function download(entry: Found, credit: { credit: string; source: string }): Promise<void> {
    const photo = await politeFetch(entry.thumbnail);
    const type = photo.headers.get("content-type") ?? "";
    const extension = type.includes("png") ? ".png" : type.includes("webp") ? ".webp" : ".jpg";
    const original = Buffer.from(await photo.arrayBuffer());
    const small = await shrinkPhoto(original);
    const file = randomBytes(8).toString("hex") + (small ? ".webp" : extension);
    writeFileSync(join(imageFolder, file), small ?? original);
    manifest[entry.page] = { file: file, credit: credit.credit, source: credit.source };
    saveManifest();
}

function saveManifest(): void {
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
}

// Photos from before we made them small. The old file stays, a server that is still running may be using it.
async function shrinkOldPhotos(pages: string[]): Promise<void> {
    const todo = pages.filter((page) => manifest[page] && !manifest[page].file.endsWith(".webp"));
    let done = 0;
    async function worker(): Promise<void> {
        while (todo.length > 0) {
            const record = manifest[todo.pop()!];
            const small = await shrinkPhoto(readFileSync(join(imageFolder, record.file)));
            if (!small) continue;
            const file = randomBytes(8).toString("hex") + ".webp";
            writeFileSync(join(imageFolder, file), small);
            record.file = file;
            done++;
        }
    }
    await Promise.all([worker(), worker(), worker(), worker(), worker(), worker(), worker(), worker()]);
    if (done > 0) {
        saveManifest();
        console.log("Made " + done + " photos smaller. Restart the server to use them.");
    }
}

const used = new Set<string>();
const missing = new Set<string>();

function addMissing(items: string[]): void {
    for (const line of items) {
        const page = parsePictureLine(line).page;
        used.add(page);
        const existing = manifest[page];
        if (!existing || !existsSync(join(imageFolder, existing.file))) {
            missing.add(page);
        }
    }
}

for (const category of pictureCategories) {
    addMissing(category.items);
}
for (const round of extraRounds) {
    if (round.kind === "picture" || round.kind === "closeup") addMissing(round.items);
}

const todo = Array.from(missing);
const downloadsAtOnce = 4;      // more than this and Wikimedia starts refusing
console.log(todo.length + " photos to download");

for (let start = 0; start < todo.length; start += 50) {
    const batch = todo.slice(start, start + 50);
    const files = batch.filter((page) => page.startsWith("File:"));
    const pages = batch.filter((page) => !page.startsWith("File:"));
    const found: Found[] = [];
    if (files.length > 0) for (const entry of await findFiles(files)) found.push(entry);
    if (pages.length > 0) for (const entry of await findPhotos(pages)) found.push(entry);
    if (found.length === 0) continue;
    const credits = await findCredits(found);

    async function worker(): Promise<void> {
        while (found.length > 0) {
            const entry = found.pop()!;
            const credit = credits.get(entry.page);
            if (!credit) continue;      // no license information, so do not use it
            try {
                await download(entry, credit);
                missing.delete(entry.page);
            } catch (error) {
                console.log("FAILED  " + entry.page + ": " + (error as Error).message);
            }
        }
    }

    const workers: Promise<void>[] = [];
    for (let i = 0; i < downloadsAtOnce; i++) {
        workers.push(worker());
    }
    await Promise.all(workers);
    console.log((todo.length - missing.size) + " / " + todo.length);
}

await shrinkOldPhotos(Array.from(used).filter((page) => !missing.has(page)));

const big = Array.from(used).filter((page) => !missing.has(page) && statSync(join(imageFolder, manifest[page].file)).size > 300000);
if (big.length > 0) console.log(big.length + " photos are bigger than 300 KB, that is slow on a phone. Install ImageMagick and run this again.");

console.log(missing.size === 0 ? "All photos ready." : "No photo for:\n" + Array.from(missing).join("\n"));
