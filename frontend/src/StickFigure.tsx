import { figureColors } from "../../shared/protocol.ts";

// The small flat version of a neon figure, for lists and buttons
export function StickFigure({ color }: { color: number }) {
    return (
        <svg className="stick" viewBox="0 0 24 40" aria-hidden="true" style={{ color: figureColors[color] }}>
            <circle cx="12" cy="7" r="4.6" />
            <path d="M12 12v13M12 25l-5 13M12 25l5 13M12 15l-7 8M12 15l7 8" />
        </svg>
    );
}

type SwatchesProps = { chosen: number; taken: number[]; onChoose: (color: number) => void };

export function Swatches({ chosen, taken, onChoose }: SwatchesProps) {
    return (
        <div className="swatches" role="group" aria-label="Your color">
            {figureColors.map((color, index) => (
                <button key={color} type="button" className="swatch" style={{ background: color }} aria-pressed={index === chosen}
                    aria-label={"Color " + (index + 1)} disabled={taken.includes(index) && index !== chosen} onClick={() => onChoose(index)} />
            ))}
        </div>
    );
}
