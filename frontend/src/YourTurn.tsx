// Runs across the screen for a moment when it becomes your turn, right above the box you answer in.
// It only covers the podium, never the question. The clock is running, so there is nothing to tap away.

export function YourTurn({ text }: { text: string }) {
    return <p className="your-turn" aria-hidden="true">{text}</p>;
}
