// Turns the one-line question format into pieces.

export function splitAnswers(text: string): string[] {
    return text.split("|").map((answer) => answer.trim()).filter((answer) => answer !== "");
}

// "Hippo | Hippopotamus @ Hippopotamus"
export function parsePictureLine(line: string): { answers: string[]; page: string } {
    const parts = line.split(" @ ");
    const answers = splitAnswers(parts[0]);
    const page = parts.length > 1 ? parts[1].trim() : answers[0];
    return { answers: answers, page: page };
}

// "I'll be ____ => back"
export function parseTextLine(line: string): { clue: string; answers: string[] } {
    const parts = line.split(" => ");
    return { clue: parts[0].trim(), answers: splitAnswers(parts[1]) };
}

// "Castle" -> "TLSCEA", never the word itself
export function scramble(word: string): string {
    const letters = word.toUpperCase().split("");
    let mixed = letters.join("");
    while (mixed === word.toUpperCase()) {
        for (let i = letters.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const temp = letters[i];
            letters[i] = letters[j];
            letters[j] = temp;
        }
        mixed = letters.join("");
    }
    return mixed;
}

// "Green Day" -> "GRN DY"
export function removeVowels(text: string): string {
    return text.toUpperCase().replace(/[AEIOU]/g, "").replace(/\s+/g, " ").trim();
}

// Wikipedia credits can hold web code, email addresses and whole stories. Keeps the name and the license.
export function cleanCredit(credit: string): string {
    const cut = credit.lastIndexOf(" (");
    const license = cut === -1 ? "" : credit.slice(cut);
    let artist = cut === -1 ? credit : credit.slice(0, cut);

    artist = artist
        .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
        .replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&")
        .replace(/<[^>]*>/g, " ")
        .replace(/\S+@\S+|https?:\/\/\S+/g, " ")
        .replace(/\s+/g, " ").trim();

    if (artist === "" || /^see (the )?file|^unknown/i.test(artist)) {
        artist = "Wikimedia Commons";
    }
    if (artist.length > 50) {
        artist = artist.slice(0, 50).replace(/\s+\S*$/, "") + "...";
    }
    return artist + license;
}
