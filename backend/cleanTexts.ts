// What a browser sends can be anything. Keeps at most five texts of at most 80 letters.

const longest = 80;

export function cleanTexts(texts: unknown, keep: "start" | "end"): string[] {
    if (!Array.isArray(texts)) return [];
    return texts.filter((text): text is string => typeof text === "string" && text.trim() !== "").slice(0, 5)
        .map((text) => keep === "start" ? text.slice(0, longest) : text.slice(-longest));
}
