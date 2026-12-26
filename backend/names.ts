// Makes a player's name safe to show to strangers.

const longestName = 20;

// Written in ROT13 (a = n, b = o, ...), so nobody has to read them here.
// These are rude in any place, also inside another word:
const rudeAnywhere = decode("shpx avttre avttn snttbg ovgpu juber uvgyre chffl qvyqb fyhg ergneq nffubyr cravf oybjwbo wvmm ohyyfuvg");
// These only as a whole word, because they are also part of normal names (Harshit, Hancock, Nazir):
const rudeWords = decode("fuvg phag phagf xvxr fcvp puvax pbba pbpx genaal crqb encvfg encr snt cnxv tbbx anmv anmvf cbea phz xxx");

function decode(text: string): string[] {
    return text.replace(/[a-z]/g, (letter) => String.fromCharCode((letter.charCodeAt(0) - 97 + 13) % 26 + 97)).split(" ");
}

// Sees through "Sh1t", "S H I T" and letters with accents
export function isRude(text: string): boolean {

    const readable = text.toLowerCase()
        .normalize("NFKD").replace(/\p{M}/gu, "")
        .replace(/0/g, "o").replace(/[1!|]/g, "i").replace(/3/g, "e").replace(/[4@]/g, "a").replace(/[5$]/g, "s").replace(/7/g, "t")
        .replace(/([a-z])\1\1+/g, "$1");            // "shiiiit"
    const words = readable.split(/[^a-z]+/);
    const joined = words.join("");
    if (rudeAnywhere.some((rude) => joined.includes(rude))) return true;
    return words.some((word) => rudeWords.includes(word)) || rudeWords.includes(joined);
}

// Gives back "" when nothing readable is left
export function cleanName(name: string): string {

    const visible = name.normalize("NFKC")
        .replace(/\s+/g, " ")
        .replace(/[\p{C}\u115F\u1160\u2800\u3164\uFFA0]/gu, "")      // invisible, or turns the text around
        .replace(/(\p{M}{2})\p{M}+/gu, "$1")                         // towers of accents that cover other text
        .trim();
    const short = Array.from(visible).slice(0, longestName).join("").trim();
    if (isRude(short)) return "Player " + (10 + Math.floor(Math.random() * 90));
    return short;
}
