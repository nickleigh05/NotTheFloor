// The TV set: the black hall, the raised crescent with its two ramps, the podium, the lamps and the giant screen.
//
// Seen from the audience (the camera side, +z):
//
//          ______ screen ______
//        /      ( podium )      \        the crescent: high at the back, its two tips run down
//       |    ______________    |         to the left and right of the floor
//        \  |              |  /
//           |    floor     |
//           |______________|

import {
    AdditiveBlending, AmbientLight, BoxGeometry, BufferGeometry, CatmullRomCurve3, CircleGeometry, Color, ConeGeometry, CylinderGeometry,
    DirectionalLight, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshPhongMaterial,
    PlaneGeometry, PointLight, Quaternion, Scene, ShaderMaterial, SphereGeometry, TubeGeometry, Vector3, type CanvasTexture,
} from "three";

export const floorWidth = 10;
export const floorDepth = 8;
export const stageHeight = 1.8;
export const podium = { x: 0, z: -10.2, radius: 3 };
export const screenSize = { width: 12, height: 6.75, bottom: 3, z: -14.8 };

const white = "#a9ccff";        // strip lights
const yellow = "#ffd400";


// ======================================= the crescent =======================================

// A crescent moon is what is left of a big circle after a second circle bites a piece out of it
const inner = { z: 0.2, radius: 7.6, tip: 1.522 };
const outer = { z: -5, radius: 9, tip: 2.137 };

// side: -1 = left tip, 0 = middle of the back, 1 = right tip. across: 0 = inner edge, 1 = outer edge
function crescentPoint(side: number, across: number): Vector3 {
    const a = side * inner.tip;
    const b = side * outer.tip;
    const x = Math.sin(a) * inner.radius * (1 - across) + Math.sin(b) * outer.radius * across;
    const z = (inner.z - Math.cos(a) * inner.radius) * (1 - across) + (outer.z - Math.cos(b) * outer.radius) * across;
    return new Vector3(x, rampHeight(side), z);
}

function rampHeight(side: number): number {
    const part = Math.min(1, Math.max(0, (Math.abs(side) - 0.32) / 0.66));
    return stageHeight * (1 - part * part * (3 - 2 * part));
}

// The way from a spot on the floor up the ramp to the podium, or down again when reversed
export function rampPath(from: Vector3, side: -1 | 1): Vector3[] {
    const path = [from.clone(), new Vector3(side * (floorWidth / 2 + 0.6), 0, Math.min(from.z, 2.5))];
    for (const part of [0.9, 0.75, 0.6, 0.45, 0.32]) path.push(crescentPoint(side * part, 0.5));
    path.push(podiumSpot(side));
    return path;
}

export function podiumSpot(side: -1 | 1): Vector3 {
    return new Vector3(side * 2.05, stageHeight, podium.z);
}

function crescentGeometry(): BufferGeometry {
    const points: number[] = [];
    const faces: number[] = [];
    const steps = 72;
    for (let i = 0; i <= steps; i++) {
        const side = (i / steps) * 2 - 1;
        const front = crescentPoint(side, 0);
        const back = crescentPoint(side, 1);
        points.push(front.x, front.y, front.z, back.x, back.y, back.z);     // the top
        points.push(front.x, front.y, front.z, front.x, -0.4, front.z);     // the wall on the floor side
        if (i === steps) break;
        const now = i * 4;
        const next = now + 4;
        faces.push(now, now + 1, next, now + 1, next + 1, next);
        faces.push(now + 2, next + 2, now + 3, now + 3, next + 2, next + 3);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    return geometry;
}


// ======================================= building it =======================================

export type StudioSet = {
    update: (now: number, passed: number) => void;
    setMood: (myMove: boolean, active: "left" | "right" | null, activeIsMe: boolean) => void;
};

function tube(points: Vector3[], thickness: number, closed: boolean, rounded: boolean): TubeGeometry {
    const curve = new CatmullRomCurve3(points, closed, "catmullrom", rounded ? 0.5 : 0);
    return new TubeGeometry(curve, points.length * (rounded ? 4 : 1), thickness, 6, closed);
}

function ring(radiusX: number, radiusZ: number, from: number, to: number): Vector3[] {
    const points: Vector3[] = [];
    for (let i = 0; i <= 32; i++) {
        const angle = from + (to - from) * (i / 32);
        points.push(new Vector3(Math.sin(angle) * radiusX, 0, Math.cos(angle) * radiusZ));
    }
    return points;
}

const beamVertex = `
    varying float down;
    varying vec3 look;
    varying vec3 side;
    void main() {
        down = 0.5 - position.y / 13.0;
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        look = normalize(-seen.xyz);
        side = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * seen;
    }
`;
const beamFragment = `
    uniform vec3 color;
    varying float down;
    varying vec3 look;
    varying vec3 side;
    void main() {
        float soft = pow(abs(dot(normalize(side), normalize(look))), 2.0);
        gl_FragColor = vec4(color, 0.34 * soft * pow(1.0 - down, 1.6));
    }
`;
const groundFragment = `
    varying vec2 spot;
    uniform vec3 color;
    void main() {
        float far = length((spot - vec2(0.0, 2.0)) / vec2(1.25, 1.0));
        gl_FragColor = vec4(vec3(0.008, 0.016, 0.045) + color * 0.42 * exp(-far * far / 60.0), 1.0);
    }
`;
const groundVertex = `
    varying vec2 spot;
    void main() {
        spot = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

export function buildSet(scene: Scene, screenTexture: CanvasTexture, calm: boolean): StudioSet {

    scene.background = new Color("#02040b");
    const trim = new MeshBasicMaterial({ color: white });
    const steps = new MeshBasicMaterial({ color: "#2f7dff" });
    const black = new MeshPhongMaterial({ color: "#0b1533", specular: "#16316e", shininess: 24, side: DoubleSide });

    scene.add(new AmbientLight("#5b7cc8", 1.1));
    const key = new DirectionalLight("#7aa5ff", 1.4);
    key.position.set(-6, 14, 8);
    scene.add(key);
    const screenLight = new PointLight("#4f8cff", 26, 30, 1.6);
    screenLight.position.set(0, 6, -11.5);
    scene.add(screenLight);

    // the shiny ground, brighter around the floor
    const ground = new Mesh(new CircleGeometry(45, 48), new ShaderMaterial({
        vertexShader: groundVertex, fragmentShader: groundFragment, uniforms: { color: { value: new Color("#0a5fe0") } },
    }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.36;
    scene.add(ground);

    // a strip light around the floor
    const w = floorWidth / 2 + 0.1;
    const d = floorDepth / 2 + 0.1;
    for (const [x, z, long, deep] of [[0, d, w * 2 + 0.1, 0.1], [0, -d, w * 2 + 0.1, 0.1], [w, 0, 0.1, d * 2], [-w, 0, 0.1, d * 2]]) {
        const bar = new Mesh(new BoxGeometry(long, 0.1, deep), trim);
        bar.position.set(x, -0.08, z);
        scene.add(bar);
    }

    // the crescent with its strip lights, and light lines on the ramps
    scene.add(new Mesh(crescentGeometry(), black));
    for (const across of [0, 1]) {
        const edge: Vector3[] = [];
        for (let i = 0; i <= 48; i++) edge.push(crescentPoint((i / 48) * 2 - 1, across).add(new Vector3(0, 0.04, 0)));
        scene.add(new Mesh(tube(edge, 0.05, false, true), trim));
    }
    for (const side of [-1, 1]) {
        for (let part = 0.36; part < 0.93; part += 0.055) {
            const from = crescentPoint(side * part, 0.12).add(new Vector3(0, 0.03, 0));
            const to = crescentPoint(side * part, 0.88).add(new Vector3(0, 0.03, 0));
            scene.add(new Mesh(tube([from, to], 0.022, false, false), steps));
        }
    }

    // the round stage
    const stage = new Mesh(new CylinderGeometry(podium.radius, podium.radius + 0.25, 0.5, 64), black);
    stage.position.set(0, stageHeight - 0.24, podium.z);
    scene.add(stage);
    for (const radius of [podium.radius, podium.radius - 0.75]) {
        const line = new Mesh(tube(ring(radius, radius, 0, Math.PI * 2).slice(0, -1), radius === podium.radius ? 0.05 : 0.02, true, true), trim);
        line.position.set(0, stageHeight + 0.02, podium.z);
        scene.add(line);
    }

    // the podium: one table, a light strip for each player's half
    const table = new Group();
    const foot = new Mesh(new BoxGeometry(1, 0.95, 0.5), black);
    foot.position.y = 0.47;
    const top = new Mesh(new CylinderGeometry(1.5, 1.4, 0.16, 48), black);
    top.scale.z = 0.4;
    top.position.y = 1;
    table.add(foot, top);
    const halves = [-1, 1].map((side) => {
        const light = new MeshBasicMaterial({ color: white });
        const strip = new Mesh(tube(ring(1.52 * side, 0.62, 0.03, Math.PI - 0.03), 0.045, false, true), light);
        strip.position.y = 1;
        const plate = new Mesh(new BoxGeometry(0.4, 0.07, 0.02), light);
        plate.position.set(side * 0.24, 0.46, 0.26);
        table.add(strip, plate);
        return { light: light, target: new Color(white) };
    });
    table.position.set(0, stageHeight, podium.z);
    scene.add(table);

    // the giant screen in a frame that is wider at the bottom
    const picture = new Mesh(new PlaneGeometry(screenSize.width, screenSize.height), new MeshBasicMaterial({ map: screenTexture }));
    picture.position.set(0, screenSize.bottom + screenSize.height / 2, screenSize.z);
    scene.add(picture);
    const low = screenSize.bottom - 0.35;
    const high = screenSize.bottom + screenSize.height + 0.3;
    const backing = new Mesh(new PlaneGeometry(14.4, 7.8), new MeshBasicMaterial({ color: "#040817" }));
    backing.position.set(0, (low + high) / 2, screenSize.z - 0.12);
    scene.add(backing);
    const corners = [new Vector3(-7, low, 0), new Vector3(7, low, 0), new Vector3(6.55, high, 0), new Vector3(-6.55, high, 0)];
    corners.forEach((corner, i) => {
        const line = new Mesh(tube([corner, corners[(i + 1) % 4]], 0.075, false, false), trim);
        const joint = new Mesh(new SphereGeometry(0.075, 8, 8), trim);
        joint.position.copy(corner);
        line.position.z = joint.position.z = screenSize.z + 0.05;
        scene.add(line, joint);
    });

    // lamps on the back wall, each with a beam that slowly sways
    const beamColor = new Color("#2f74ff");
    const beamMaterial = new ShaderMaterial({
        vertexShader: beamVertex, fragmentShader: beamFragment, uniforms: { color: { value: beamColor } },
        transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
    });
    const beamShape = new ConeGeometry(1.15, 13, 20, 1, true);
    const lampMaterial = new MeshBasicMaterial({ color: "#e4eeff" });
    const lampShape = new SphereGeometry(0.13, 10, 10);
    const beams: { pivot: Group; tilt: number; phase: number }[] = [];
    for (let i = 0; i < 16; i++) {
        const side = i < 8 ? -1 : 1;
        const place = i % 8;
        const angle = 0.52 + place * 0.16;
        const pivot = new Group();
        pivot.position.set(side * Math.sin(angle) * 17, 8.6 + (place % 2) * 2.6, 0.5 - Math.cos(angle) * 17);
        const beam = new Mesh(beamShape, beamMaterial);
        beam.position.y = -6.5;
        pivot.add(new Mesh(lampShape, lampMaterial), beam);
        pivot.rotation.order = "YXZ";
        pivot.rotation.y = -side * angle;
        beams.push({ pivot: pivot, tilt: -0.5 - (place % 3) * 0.12, phase: i * 1.7 });
        scene.add(pivot);
    }

    // rows of little lights on the wall make the hall feel big
    const dashes = new InstancedMesh(new BoxGeometry(0.9, 0.05, 0.05), new MeshBasicMaterial({ color: "#1d56c4" }), 150);
    const turn = new Quaternion();
    const up = new Vector3(0, 1, 0);
    for (let i = 0; i < 150; i++) {
        const angle = ((i % 50) / 49 - 0.5) * 4.4;
        turn.setFromAxisAngle(up, -angle);
        const spot = new Vector3(Math.sin(angle) * 23, 3 + Math.floor(i / 50) * 3.4, -Math.cos(angle) * 23);
        dashes.setMatrixAt(i, new Matrix4().compose(spot, turn, new Vector3(1, 1, 1)));
    }
    scene.add(dashes);

    const trimTarget = new Color(white);
    const beamTarget = beamColor.clone();
    const groundTarget = new Color("#0a5fe0");

    function setMood(myMove: boolean, active: "left" | "right" | null, activeIsMe: boolean): void {
        trimTarget.set(myMove ? yellow : white);
        beamTarget.set(myMove ? "#c79a00" : "#2f74ff");
        groundTarget.set(myMove ? "#7d6a10" : "#0a5fe0");
        halves[0].target.set(active === "left" ? (activeIsMe ? yellow : "#ffffff") : active === null ? white : "#12306e");
        halves[1].target.set(active === "right" ? (activeIsMe ? yellow : "#ffffff") : active === null ? white : "#12306e");
    }

    function update(now: number, passed: number): void {
        const step = 1 - Math.exp(-passed / 120);
        trim.color.lerp(trimTarget, step);
        beamColor.lerp(beamTarget, step);
        ground.material.uniforms.color.value.lerp(groundTarget, step);
        for (const half of halves) half.light.color.lerp(half.target, step);
        for (const beam of beams) {
            const sway = calm ? 0 : Math.sin(now / 2600 + beam.phase);
            beam.pivot.rotation.x = beam.tilt + sway * 0.16;
            beam.pivot.rotation.z = calm ? 0 : Math.cos(now / 3400 + beam.phase) * 0.2;
        }
    }

    return { update: update, setMood: setMood };
}
