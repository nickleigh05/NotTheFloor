// The LED floor: lit squares, white lines around every territory, category names, and the flip when a square is captured.

import { BoxGeometry, CanvasTexture, Color, Mesh, MeshBasicMaterial, PlaneGeometry, Raycaster, Scene, ShaderMaterial, Vector2, Vector3, Vector4, type Camera } from "three";
import { floorDepth, floorWidth } from "./set.ts";
import type { SquareLook } from "../floorLayout.ts";
import type { Label, StudioPicture } from "./types.ts";

const thickness = 0.3;
const flipMs = 700;

type Style = { base: string; lamp: string; height: number };

const styles: Record<SquareLook, Style> = {
    blue: { base: "#0a5fe0", lamp: "#1c7bff", height: 0 },
    option: { base: "#0a5fe0", lamp: "#1c7bff", height: 0.08 },
    pickable: { base: "#0a5fe0", lamp: "#1c7bff", height: 0.12 },
    faded: { base: "#041d4d", lamp: "#06307a", height: 0 },
    selected: { base: "#ffd400", lamp: "#ffe44d", height: 0.28 },
    lit: { base: "#f4f7ff", lamp: "#ffffff", height: 0.28 },
    golden: { base: "#6b4304", lamp: "#c98f2c", height: 0.28 },         // dark gold with a shine moving over it, so nobody takes it for their turn
};

const vertexProgram = `
    varying vec3 place;
    varying vec3 side;
    void main() {
        place = position;
        side = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

// Runs for every pixel of a square: lamp in the middle, white line on the edges of a territory
const squareProgram = `
    uniform vec3 base;
    uniform vec3 lamp;
    uniform vec4 lines;         // left, right, back, front: 1 = this edge has a white line
    uniform vec2 size;
    uniform float bright;
    uniform vec4 mine;          // your own territory: your color, and 1 = switched on
    uniform float shine;        // where the band of light is that moves over a golden square, 0 = no band
    varying vec3 place;
    varying vec3 side;
    void main() {
        if (abs(side.y) < 0.5) {
            gl_FragColor = vec4(base * bright * 0.45, 1.0);
            return;
        }
        vec2 half_ = size / 2.0;
        vec3 color = mix(lamp, base, smoothstep(0.0, 0.75, length(place.xz / size))) * bright;
        vec4 distances = vec4(place.x + half_.x, half_.x - place.x, place.z + half_.y, half_.y - place.z);

        float nearest = min(min(distances.x, distances.y), min(distances.z, distances.w));
        float band = shine == 0.0 ? 0.0 : exp(-pow((place.x + place.z * 0.5) / size.x + 1.5 - shine * 3.0, 2.0) * 40.0);
        color = mix(color, vec3(1.0, 0.96, 0.84), band * 0.85);
        color *= 1.0 - 0.3 * (1.0 - smoothstep(0.008, 0.02, nearest));         // faint seam inside a territory

        vec4 away = distances + (1.0 - lines) * 100.0;
        float line = min(min(away.x, away.y), min(away.z, away.w));
        float glow = 0.4 * exp(-line / 0.08) * (1.0 - mine.a);
        float tube = smoothstep(0.03, 0.05, line) * (1.0 - smoothstep(0.15, 0.17, line)) * mine.a;       // a neon tube along the inside
        color *= 1.0 - 0.65 * mine.a * exp(-max(line - 0.15, 0.0) / 0.12);         // darker around it, so every color stands out on the blue
        color = mix(color, mine.rgb, tube);
        float solid = 1.0 - smoothstep(0.03, 0.045, line);
        gl_FragColor = vec4(mix(color, vec3(1.0), max(glow, solid)), 1.0);
    }
`;

type Square = {
    mesh: Mesh<BoxGeometry, ShaderMaterial>;
    look: SquareLook;
    baseTarget: Color;
    lampTarget: Color;
    height: number;
    flipStart: number;          // 0 = not flipping
};

type Sign = { mesh: Mesh<PlaneGeometry, MeshBasicMaterial>; square: number };

// Where things go on a territory: the figure stands at the back, the words lie in front of it
export function cellSize(count: number): { width: number; depth: number; across: number } {
    const across = Math.sqrt(count);
    return { width: floorWidth / across, depth: floorDepth / across, across: across };
}

export function figureSize(count: number): number {
    return Math.min(1.5, cellSize(count).depth * 0.52);
}

function textDepth(label: Label, depth: number): number {
    return Math.min(label.block.height * depth * 0.5, depth * 0.8);
}

export function standingSpot(label: Label, count: number): Vector3 {
    const cell = cellSize(count);
    const front = (label.block.row + label.block.height) * cell.depth - floorDepth / 2;
    return new Vector3((label.block.column + label.block.width / 2) * cell.width - floorWidth / 2, 0, front - textDepth(label, cell.depth) - cell.depth * 0.06 - figureSize(count) * 0.3);
}

function drawText(label: Label, width: number, height: number, showName: boolean): CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const pen = canvas.getContext("2d")!;
    const dark = label.look === "selected" || label.look === "lit";
    pen.textAlign = "center";
    pen.textBaseline = "middle";

    // as big as possible: shrink until the longest word and all the lines fit
    const maxWidth = width * 0.92;
    const words = label.category.split(" ").filter((word) => word !== "");
    const golden = label.look === "golden";
    const nameShare = showName || golden ? 0.95 : 0;
    let size = height * 0.5;
    let lines: string[] = [];
    while (size > 8) {
        pen.font = "800 " + size + 'px "Archivo Variable", Arial, sans-serif';
        lines = [];
        for (const word of words) {
            const longer = lines.length > 0 ? lines[lines.length - 1] + " " + word : word;
            if (lines.length > 0 && pen.measureText(longer).width <= maxWidth) lines[lines.length - 1] = longer;
            else lines.push(word);
        }
        const widest = Math.max(0, ...lines.map((line) => pen.measureText(line).width));
        if (widest <= maxWidth && (lines.length + nameShare) * size * 1.02 <= height * 0.96) break;
        size *= 0.95;
    }

    let y = (height - (lines.length + nameShare) * size * 1.02) / 2 + size * 0.54;
    pen.fillStyle = dark ? "#03060f" : label.look === "faded" ? "#7f9fdc" : "#ffffff";
    for (const line of lines) {
        pen.fillText(line, width / 2, y);
        y += size * 1.02;
    }
    if (golden) {
        pen.font = "800 " + size * 0.6 + 'px "Archivo Variable", Arial, sans-serif';
        pen.fillText("★ Golden Square ★", width / 2, y, maxWidth);
    } else if (showName) {
        const nameSize = size * 0.72;
        pen.font = (label.isMe ? "800 " : "650 ") + nameSize + 'px "Archivo Variable", Arial, sans-serif';
        // in the color of the figure, on a dark plate so it can be read on blue, white and yellow. Yours is the other way around
        const boxWidth = Math.min(width, pen.measureText(label.player).width + nameSize * 0.8);
        pen.fillStyle = label.isMe ? label.color : "#03060f";
        pen.fillRect((width - boxWidth) / 2, y - nameSize * 0.62, boxWidth, nameSize * 1.2);
        pen.fillStyle = label.isMe ? "#03060f" : label.color;
        pen.fillText(label.player, width / 2, y, boxWidth - nameSize * 0.4);
    }
    return new CanvasTexture(canvas);
}

type Tiles = {
    show: (picture: StudioPicture) => void;
    redrawText: () => void;
    update: (now: number, passed: number) => void;
    heightOf: (ownerId: string) => number;
    ownerAt: (x: number, y: number, camera: Camera) => string | null;       // x and y from -1 to 1
    setHovered: (ownerId: string | null) => void;
};

export function buildTiles(scene: Scene, calm: boolean, anisotropy: number): Tiles {

    let picture: StudioPicture | null = null;
    let squares: Square[] = [];
    let signs: Sign[] = [];
    let hovered: string | null = null;
    const ray = new Raycaster();

    function buildSquares(count: number): void {
        for (const square of squares) {
            scene.remove(square.mesh);
            square.mesh.geometry.dispose();
            square.mesh.material.dispose();
        }
        squares = [];
        const cell = cellSize(count);
        for (let i = 0; i < count; i++) {
            const material = new ShaderMaterial({
                vertexShader: vertexProgram, fragmentShader: squareProgram,
                uniforms: {
                    base: { value: new Color(styles.blue.base) }, lamp: { value: new Color(styles.blue.lamp) },
                    lines: { value: new Vector4() }, size: { value: new Vector2(cell.width, cell.depth) }, bright: { value: 1 }, shine: { value: 0 },
                    mine: { value: new Vector4() },
                },
            });
            const mesh = new Mesh(new BoxGeometry(cell.width, thickness, cell.depth), material);
            mesh.position.set((i % cell.across + 0.5) * cell.width - floorWidth / 2, -thickness / 2, (Math.floor(i / cell.across) + 0.5) * cell.depth - floorDepth / 2);
            scene.add(mesh);
            squares.push({ mesh: mesh, look: "blue", baseTarget: new Color(styles.blue.base), lampTarget: new Color(styles.blue.lamp), height: 0, flipStart: 0 });
        }
    }

    function buildSigns(): void {
        for (const sign of signs) {
            scene.remove(sign.mesh);
            sign.mesh.geometry.dispose();
            sign.mesh.material.map!.dispose();
            sign.mesh.material.dispose();
        }
        if (!picture) return;
        const cell = cellSize(picture.owners.length);
        signs = picture.labels.map((label) => {
            const block = label.block;
            const wide = Math.min(block.width, 2.5) * cell.width * 0.94;
            const deep = textDepth(label, cell.depth);
            const pixels = Math.min(260, 1000 / wide);
            // on the biggest board there is only room for the category. Your own square always says "You"
            const texture = drawText(label, Math.round(wide * pixels), Math.round(deep * pixels), cell.across < 5 || label.isMe);
            texture.anisotropy = anisotropy;
            const mesh = new Mesh(new PlaneGeometry(wide, deep), new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
            mesh.rotation.x = -Math.PI / 2;
            mesh.position.x = (block.column + block.width / 2) * cell.width - floorWidth / 2;
            mesh.position.z = (block.row + block.height) * cell.depth - floorDepth / 2 - deep / 2 - cell.depth * 0.05;
            scene.add(mesh);
            return { mesh: mesh, square: block.row * cell.across + block.column };
        });
    }

    function show(next: StudioPicture): void {
        const before = picture;
        const rebuilt = before === null || before.owners.length !== next.owners.length;
        picture = next;
        if (rebuilt) buildSquares(next.owners.length);

        const across = Math.sqrt(next.owners.length);
        const owners = next.owners;
        const now = performance.now();
        const myLabel = next.labels.find((label) => label.isMe);
        const myColor = new Color(myLabel?.color ?? "#ffffff");
        const justSwapped = before?.swapped?.length ? [] : next.swapped ?? [];
        let flips = 0;
        for (let i = 0; i < owners.length; i++) {
            const square = squares[i];
            const column = i % across;
            square.look = next.looks[i];
            square.baseTarget.set(styles[square.look].base);
            square.lampTarget.set(styles[square.look].lamp);
            square.mesh.material.uniforms.lines.value.set(
                column === 0 || owners[i - 1] !== owners[i] || owners[i] === "" ? 1 : 0,
                column === across - 1 || owners[i + 1] !== owners[i] || owners[i] === "" ? 1 : 0,
                i < across || owners[i - across] !== owners[i] || owners[i] === "" ? 1 : 0,
                i >= owners.length - across || owners[i + across] !== owners[i] || owners[i] === "" ? 1 : 0,
            );
            const isMine = myLabel !== undefined && myLabel.ownerId === owners[i];
            square.mesh.material.uniforms.mine.value.set(myColor.r, myColor.g, myColor.b, isMine ? 1 : 0);
            if (!calm && !rebuilt && before.roomCode === next.roomCode && before.owners[i] !== "" && (before.owners[i] !== owners[i] || justSwapped.includes(owners[i]))) {
                square.flipStart = now + next.flipDelay + flips * 110;       // one after the other
                flips++;
            }
        }
        if (rebuilt || JSON.stringify(before.labels) !== JSON.stringify(next.labels)) buildSigns();
    }

    function update(now: number, passed: number): void {
        if (!picture) return;
        const step = calm ? 1 : 1 - Math.exp(-passed / 45);
        for (let i = 0; i < squares.length; i++) {
            const square = squares[i];
            const uniforms = square.mesh.material.uniforms;
            const canPick = square.look === "pickable";
            const target = styles[square.look].height + (canPick && picture.owners[i] === hovered ? 0.14 : 0);
            square.height += (target - square.height) * step;
            uniforms.base.value.lerp(square.baseTarget, step);
            uniforms.lamp.value.lerp(square.lampTarget, step);
            uniforms.shine.value = square.look !== "golden" ? 0 : calm ? 0.5 : (now % 1600) / 1600;
            uniforms.bright.value = canPick && !calm ? 1.1 + 0.24 * Math.sin(now / 175) : 1;

            let jump = 0;
            square.mesh.rotation.x = 0;
            if (square.flipStart > 0) {
                const part = Math.max(0, (now - square.flipStart) / flipMs);
                if (part >= 1) {
                    square.flipStart = 0;
                } else {
                    const eased = part * part * (3 - 2 * part);
                    square.mesh.rotation.x = eased * Math.PI * 2;
                    jump = Math.sin(part * Math.PI) * cellSize(squares.length).depth * 0.75;
                }
            }
            square.mesh.position.y = square.height - thickness / 2 + jump;
        }

        const flipping = squares.some((square) => square.flipStart > 0);
        for (const sign of signs) {
            sign.mesh.position.y = squares[sign.square].height + 0.012;
            sign.mesh.visible = !flipping || picture.owners.every((owner, i) => owner !== picture!.owners[sign.square] || squares[i].flipStart === 0);
        }
    }

    function heightOf(ownerId: string): number {
        const index = picture ? picture.owners.indexOf(ownerId) : -1;
        return index === -1 ? 0 : squares[index].height;
    }

    function ownerAt(x: number, y: number, camera: Camera): string | null {
        ray.setFromCamera(new Vector2(x, y), camera);
        const hit = ray.intersectObjects(squares.map((square) => square.mesh))[0];
        if (!hit) return null;
        const index = squares.findIndex((square) => square.mesh === hit.object);
        return squares[index].look === "pickable" ? picture!.owners[index] : null;
    }

    return {
        show: show, redrawText: buildSigns, update: update, heightOf: heightOf, ownerAt: ownerAt,
        setHovered: (ownerId) => { hovered = ownerId; },
    };
}
