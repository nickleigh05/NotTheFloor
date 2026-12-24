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
