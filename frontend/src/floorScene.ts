// The 3D floor, drawn with three.js. It knows nothing about the rules: Floor3D.tsx tells it how every
// square should look, and the scene moves there smoothly. It only draws while something moves.

import {
    BoxGeometry, CanvasTexture, Color, ColorManagement, LinearSRGBColorSpace, Mesh, MeshBasicMaterial, PerspectiveCamera,
    PlaneGeometry, Raycaster, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderer,
} from "three";
import type { Block } from "./FloorBoard.tsx";

export type SquareLook = "blue" | "selected" | "lit" | "pickable" | "option" | "faded";
export type Label = { ownerId: string; category: string; player: string; isMe: boolean; look: SquareLook; block: Block };
export type FloorPicture = {
    roomCode: string;
    owners: string[];
    looks: SquareLook[];        // one for every square
    labels: Label[];            // one for every territory
    myMove: boolean;
};
export type FloorScene = { show: (picture: FloorPicture) => void; close: () => void };

const boardWidth = 5;           // the floor is always this wide, squares get smaller on bigger boards
const thickness = 0.3;
const flipMs = 700;

ColorManagement.enabled = false;        // use exactly the colors from style.css

type Style = { base: string; lamp: string; height: number };

const styles: Record<SquareLook, Style> = {
    blue: { base: "#0a5fe0", lamp: "#1c7bff", height: 0 },
    option: { base: "#0a5fe0", lamp: "#1c7bff", height: 0.1 },
    pickable: { base: "#0a5fe0", lamp: "#1c7bff", height: 0.14 },
    faded: { base: "#041d4d", lamp: "#06307a", height: 0 },
    selected: { base: "#ffd400", lamp: "#ffe44d", height: 0.32 },
    lit: { base: "#f4f7ff", lamp: "#ffffff", height: 0.32 },
};

// Passes the place inside the square on to the color program below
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
    uniform float size;
    uniform float bright;
    varying vec3 place;
    varying vec3 side;
    void main() {
        if (abs(side.y) < 0.5) {
            gl_FragColor = vec4(base * bright * 0.45, 1.0);
            return;
        }
        float half_ = size / 2.0;
        vec3 color = mix(lamp, base, smoothstep(0.0, 0.75, length(place.xz) / size)) * bright;
        vec4 distances = vec4(place.x + half_, half_ - place.x, place.z + half_, half_ - place.z);

        float nearest = min(min(distances.x, distances.y), min(distances.z, distances.w));
        color *= 1.0 - 0.3 * (1.0 - smoothstep(0.004, 0.012, nearest));        // faint seam inside a territory

        vec4 away = distances + (1.0 - lines) * 100.0;
        float line = min(min(away.x, away.y), min(away.z, away.w));
        float glow = 0.4 * exp(-line / 0.045);
        float solid = 1.0 - smoothstep(0.018, 0.026, line);
        gl_FragColor = vec4(mix(color, vec3(1.0), max(glow, solid)), 1.0);
    }
`;

// The light the floor throws on the stage
const glowProgram = `
    uniform vec3 color;
    varying vec3 place;
    void main() {
        vec2 outside = max(abs(place.xy) - vec2(2.3), 0.0);
        gl_FragColor = vec4(color, 0.6 * pow(max(0.0, 1.0 - length(outside) / 1.1), 2.0));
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

// After a duel the floor is drawn anew. Remembering the last owners lets us show which squares changed hands.
let lastRoom = "";
let lastOwners: string[] = [];

function drawText(label: Label, width: number, height: number): CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const pen = canvas.getContext("2d")!;
    const dark = label.look === "selected" || label.look === "lit";
    const faded = label.look === "faded";
    pen.textAlign = "center";
    pen.textBaseline = "middle";

    // as big as possible: shrink until the longest word and all the lines fit
    const maxWidth = width * 0.88;
    const words = label.category.split(" ");
    let size = Math.min(height * 0.24, width * 0.2);
    let lines: string[] = [];
    while (size > 8) {
        pen.font = "800 " + size + 'px "Archivo Variable", Arial, sans-serif';
        lines = [];
        for (const word of words) {
            const longer = lines.length > 0 ? lines[lines.length - 1] + " " + word : word;
            if (lines.length > 0 && pen.measureText(longer).width <= maxWidth) lines[lines.length - 1] = longer;
            else lines.push(word);
        }
        const widest = Math.max(...lines.map((line) => pen.measureText(line).width));
        if (widest <= maxWidth && lines.length * size * 1.05 + size * 1.3 <= height * 0.86) break;
        size *= 0.94;
    }

    const nameSize = Math.max(size * 0.68, Math.min(height, width) * 0.1);
    const total = lines.length * size * 1.05 + nameSize * 1.5;
    let y = (height - total) / 2 + size * 0.52;
    pen.fillStyle = dark ? "#03060f" : faded ? "#7f9fdc" : "#ffffff";
    for (const line of lines) {
        pen.fillText(line, width / 2, y);
        y += size * 1.05;
    }

    y += nameSize * 0.75 - size * 0.52 + nameSize * 0.12;
    pen.font = (label.isMe ? "800 " : "500 ") + nameSize + 'px "Archivo Variable", Arial, sans-serif';
    if (label.isMe) {
        const boxWidth = pen.measureText(label.player).width + nameSize;
        pen.fillStyle = dark ? "#03060f" : "#ffffff";
        pen.fillRect((width - boxWidth) / 2, y - nameSize * 0.68, boxWidth, nameSize * 1.3);
        pen.fillStyle = dark ? "#ffd400" : "#03060f";
    }
    pen.fillText(label.player, width / 2, y, maxWidth);
    return new CanvasTexture(canvas);
}

export function createFloorScene(holder: HTMLElement, onPick: (ownerId: string) => void): FloorScene {

    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    renderer.outputColorSpace = LinearSRGBColorSpace;       // together with ColorManagement: no color changes
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    holder.append(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(32, 1, 0.1, 100);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const openedAt = performance.now();

    const glow = new Mesh(new PlaneGeometry(boardWidth * 2, boardWidth * 2), new ShaderMaterial({
        vertexShader: vertexProgram, fragmentShader: glowProgram, transparent: true, depthWrite: false,
        uniforms: { color: { value: new Color("#0a5fe0") } },
    }));
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = -thickness - 0.02;
    scene.add(glow);

    let picture: FloorPicture | null = null;
    let squares: Square[] = [];
    let signs: Sign[] = [];
    let hovered: string | null = null;
    let frame = 0;
    let lastFrame = 0;
    let closed = false;

    function wake(): void {
        if (frame === 0 && !closed) {
            lastFrame = performance.now();
            frame = requestAnimationFrame(draw);
        }
    }


    // ======================================= camera =======================================

    // Looks down at the floor and stands exactly far enough away to see all of it. `extra` = tilt during the entrance
    function placeCamera(extra: number): void {
        const width = holder.clientWidth;
        const height = holder.clientHeight;
        if (width === 0 || height === 0) return;
        camera.aspect = width / height;
        // a tall phone screen looks from higher up, so the squares stay big enough to tap
        const angle = (camera.aspect > 1.15 ? 0.95 : 1.12) - extra;
        const half = boardWidth / 2;
        const corner = new Vector3();
        let near = 3;
        let far = 60;
        let middle = 0;
        for (let step = 0; step < 20; step++) {
            const distance = (near + far) / 2;
            camera.position.set(0, Math.sin(angle) * distance, Math.cos(angle) * distance);
            camera.lookAt(0, 0, 0);
            camera.updateProjectionMatrix();
            camera.updateMatrixWorld();
            let left = 0;
            let top = -Infinity;
            let bottom = Infinity;
            for (const x of [-half, half]) {
                for (const z of [-half, half]) {
                    for (const y of [-thickness, 0.34]) {
                        corner.set(x, y, z).project(camera);
                        left = Math.max(left, Math.abs(corner.x));
                        top = Math.max(top, corner.y);
                        bottom = Math.min(bottom, corner.y);
                    }
                }
            }
            middle = (top + bottom) / 2;
            const fits = left < 0.9 && (top - bottom) / 2 < 0.9;
            if (fits) far = distance;
            else near = distance;
        }
        // slide the picture so the floor sits in the middle of it
        camera.projectionMatrix.elements[9] += middle;
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }

    const resizing = new ResizeObserver(() => {
        renderer.setSize(holder.clientWidth, holder.clientHeight);
        placeCamera(0);
        wake();
    });
    resizing.observe(holder);


    // ======================================= what to show =======================================

    function buildSquares(count: number): void {
        for (const square of squares) {
            scene.remove(square.mesh);
            square.mesh.geometry.dispose();
            square.mesh.material.dispose();
        }
        squares = [];
        const across = Math.sqrt(count);
        const size = boardWidth / across;
        for (let i = 0; i < count; i++) {
            const material = new ShaderMaterial({
                vertexShader: vertexProgram, fragmentShader: squareProgram,
                uniforms: {
                    base: { value: new Color(styles.blue.base) }, lamp: { value: new Color(styles.blue.lamp) },
                    lines: { value: new Vector4() }, size: { value: size }, bright: { value: 1 },
                },
            });
            const mesh = new Mesh(new BoxGeometry(size, thickness, size), material);
            mesh.position.set((i % across + 0.5) * size - boardWidth / 2, -thickness / 2, (Math.floor(i / across) + 0.5) * size - boardWidth / 2);
            scene.add(mesh);
            squares.push({ mesh: mesh, look: "blue", baseTarget: new Color(styles.blue.base), lampTarget: new Color(styles.blue.lamp), height: 0, flipStart: 0 });
        }
    }

    function buildSigns(next: FloorPicture): void {
        for (const sign of signs) {
            scene.remove(sign.mesh);
            sign.mesh.geometry.dispose();
            sign.mesh.material.map!.dispose();
            sign.mesh.material.dispose();
        }
        const across = Math.sqrt(next.owners.length);
        const size = boardWidth / across;
        const pixels = Math.max(300, 1100 / across);
        signs = next.labels.map((label) => {
            const block = label.block;
            // more than two squares wide or high only makes the letters huge
            const wide = Math.min(block.width, 2.5);
            const high = Math.min(block.height, 2);
            const texture = drawText(label, Math.round(wide * pixels), Math.round(high * pixels));
            texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
            const mesh = new Mesh(new PlaneGeometry(wide * size, high * size), new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
            mesh.rotation.x = -Math.PI / 2;
            mesh.position.x = (block.column + block.width / 2) * size - boardWidth / 2;
            mesh.position.z = (block.row + block.height / 2) * size - boardWidth / 2;
            scene.add(mesh);
            return { mesh: mesh, square: block.row * across + block.column };
        });
    }

    function show(next: FloorPicture): void {
        const before = picture;
        const firstTime = before === null || before.owners.length !== next.owners.length;
        picture = next;
        if (firstTime) buildSquares(next.owners.length);

        const across = Math.sqrt(next.owners.length);
        const owners = next.owners;
        const now = performance.now();
        const comparable = lastRoom === next.roomCode && lastOwners.length === owners.length;
        let flips = 0;

        for (let i = 0; i < owners.length; i++) {
            const square = squares[i];
            const column = i % across;
            square.look = next.looks[i];
            square.baseTarget.set(styles[square.look].base);
            square.lampTarget.set(styles[square.look].lamp);
            square.mesh.material.uniforms.lines.value.set(
                column === 0 || owners[i - 1] !== owners[i] ? 1 : 0,
                column === across - 1 || owners[i + 1] !== owners[i] ? 1 : 0,
                i < across || owners[i - across] !== owners[i] ? 1 : 0,
                i >= owners.length - across || owners[i + across] !== owners[i] ? 1 : 0,
            );
            if (firstTime) {
                square.mesh.material.uniforms.base.value.copy(square.baseTarget);
                square.mesh.material.uniforms.lamp.value.copy(square.lampTarget);
            }
            if (!calm && comparable && lastOwners[i] !== owners[i]) {
                square.flipStart = now + (firstTime ? 450 : 0) + flips * 110;        // one after the other
                flips++;
            }
        }
        lastRoom = next.roomCode;
        lastOwners = owners.slice();

        glow.material.uniforms.color.value.set(next.myMove ? "#ffd400" : "#0a5fe0");
        if (!before || JSON.stringify(before.labels) !== JSON.stringify(next.labels)) buildSigns(next);
        wake();
    }

    // the letters are drawn once, so draw them again when the font has arrived
    document.fonts.load('800 40px "Archivo Variable"').then(() => {
        if (closed || !picture) return;
        buildSigns(picture);
        wake();
    }, () => {});


    // ======================================= drawing =======================================

    function draw(now: number): void {
        frame = 0;
        const passed = Math.min(60, now - lastFrame);
        lastFrame = now;
        const step = calm ? 1 : 1 - Math.exp(-passed / 45);        // how far to move towards the target this frame
        let moving = false;

        for (let i = 0; i < squares.length; i++) {
            const square = squares[i];
            const uniforms = square.mesh.material.uniforms;
            const canPick = square.look === "pickable";
            const target = styles[square.look].height + (canPick && picture!.owners[i] === hovered ? 0.14 : 0);

            square.height += (target - square.height) * step;
            uniforms.base.value.lerp(square.baseTarget, step);
            uniforms.lamp.value.lerp(square.lampTarget, step);
            if (Math.abs(target - square.height) > 0.001) moving = true;
            if (Math.abs(uniforms.base.value.r - square.baseTarget.r) + Math.abs(uniforms.base.value.b - square.baseTarget.b) > 0.004) moving = true;

            uniforms.bright.value = canPick && !calm ? 1.1 + 0.22 * Math.sin(now / 175) : 1;
            if (canPick && !calm) moving = true;

            let jump = 0;
            square.mesh.rotation.x = 0;
            if (square.flipStart > 0) {
                const part = Math.max(0, (now - square.flipStart) / flipMs);
                if (part >= 1) {
                    square.flipStart = 0;
                } else {
                    const eased = part * part * (3 - 2 * part);
                    square.mesh.rotation.x = eased * Math.PI * 2;
                    jump = Math.sin(part * Math.PI) * boardWidth / Math.sqrt(squares.length) * 0.75;
                }
                moving = true;
            }
            square.mesh.position.y = square.height - thickness / 2 + jump;
        }

        const flipping = squares.some((square) => square.flipStart > 0);
        for (const sign of signs) {
            sign.mesh.position.y = squares[sign.square].height + 0.012;
            sign.mesh.visible = !flipping || picture!.owners.every((owner, i) => owner !== picture!.owners[sign.square] || squares[i].flipStart === 0);
        }

        // the camera rises into place when the floor appears
        const entrance = calm ? 1 : Math.min(1, (now - openedAt) / 700);
        if (entrance < 1) moving = true;
        placeCamera(0.35 * Math.pow(1 - entrance, 3));

        renderer.render(scene, camera);
        if (moving) frame = requestAnimationFrame(draw);
    }


    // ======================================= tapping a square =======================================

    const ray = new Raycaster();

    function ownerAt(event: MouseEvent): string | null {
        const area = renderer.domElement.getBoundingClientRect();
        ray.setFromCamera(new Vector2((event.clientX - area.left) / area.width * 2 - 1, 1 - (event.clientY - area.top) / area.height * 2), camera);
        const hit = ray.intersectObjects(squares.map((square) => square.mesh))[0];
        if (!hit) return null;
        const index = squares.findIndex((square) => square.mesh === hit.object);
        return squares[index].look === "pickable" ? picture!.owners[index] : null;
    }

    renderer.domElement.addEventListener("pointermove", (event) => {
        const owner = event.pointerType === "touch" ? null : ownerAt(event);
        renderer.domElement.style.cursor = owner ? "pointer" : "";
        if (owner !== hovered) {
            hovered = owner;
            wake();
        }
    });
    renderer.domElement.addEventListener("pointerleave", () => { hovered = null; });
    renderer.domElement.addEventListener("click", (event) => {
        const owner = ownerAt(event);
        if (owner) onPick(owner);
    });

    function close(): void {
        closed = true;
        cancelAnimationFrame(frame);
        resizing.disconnect();
        scene.traverse((thing) => {
            if (thing instanceof Mesh) {
                thing.geometry.dispose();
                thing.material.map?.dispose();
                thing.material.dispose();
            }
        });
        renderer.dispose();
        renderer.forceContextLoss();        // browsers only allow a few 3D pictures at once
        renderer.domElement.remove();
    }

    return { show: show, close: close };
}
