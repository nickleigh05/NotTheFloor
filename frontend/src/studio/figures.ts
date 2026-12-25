// The neon stick figures. Every figure is nine glowing tubes and a ring for a head.
// All tubes of all figures are drawn together (InstancedMesh), so 25 people cost as much as one.

import {
    CanvasTexture, CapsuleGeometry, CircleGeometry, Color, InstancedMesh, Matrix4, Quaternion, Scene, ShaderMaterial,
    Sprite, SpriteMaterial, TorusGeometry, Vector3, type BufferGeometry, type Camera,
} from "three";
import { podiumSpot, rampPath } from "./set.ts";
import { cellSize, standingSpot } from "./tiles.ts";
import type { Mood, Person, StudioPicture } from "./types.ts";

const maxPeople = 30;
const bonesEach = 9;
const boneLength = 0.22;        // for a figure that is 1 high


// ======================================= poses =======================================

// Angles in radians. arm and leg: 0 = hanging down, positive = forward, pi = straight up
type Pose = {
    legL: number; legR: number; kneeL: number; kneeR: number;
    armL: number; armR: number; spreadL: number; spreadR: number; elbowL: number; elbowR: number;
    lean: number; lift: number; twist: number;
};

function posture(mood: Mood, walking: boolean, time: number, phase: number): Pose {
    const breath = Math.sin(time * 2 + phase);
    const pose: Pose = {
        legL: 0.04, legR: -0.04, kneeL: 0, kneeR: 0, armL: 0.08 + breath * 0.05, armR: 0.08 - breath * 0.05,
        spreadL: 0.24, spreadR: 0.24, elbowL: 0.3, elbowR: 0.3, lean: 0, lift: breath * 0.006, twist: breath * 0.06,
    };
    if (walking) {
        const swing = Math.sin(time * 11 + phase);
        const other = Math.cos(time * 11 + phase);
        pose.legL = swing * 0.75;
        pose.legR = -swing * 0.75;
        pose.kneeL = 0.25 + Math.max(0, other) * 0.9;
        pose.kneeR = 0.25 + Math.max(0, -other) * 0.9;
        pose.armL = -swing * 0.9;
        pose.armR = swing * 0.9;
        pose.spreadL = pose.spreadR = 0.12;
        pose.elbowL = pose.elbowR = 1.2;
        pose.lean = 0.16;
        pose.lift = Math.abs(other) * 0.04;
        pose.twist = 0;
        return pose;
    }
    if (mood === "ready") {         // hands on the podium
        pose.armL = pose.armR = 0.75 + breath * 0.04;
        pose.elbowL = pose.elbowR = 0.75;
        pose.spreadL = pose.spreadR = 0.12;
        pose.lean = 0.08;
        pose.twist = 0;
    }
    if (mood === "cheer") {
        const hop = Math.abs(Math.sin(time * 6 + phase));
        pose.armL = 2.75 + Math.sin(time * 12) * 0.2;
        pose.armR = 2.75 - Math.sin(time * 12) * 0.2;
        pose.spreadL = pose.spreadR = 0.45;
        pose.elbowL = pose.elbowR = 0.15;
        pose.lift = hop * 0.16;
        pose.kneeL = pose.kneeR = (1 - hop) * 0.5;
        pose.legL = pose.legR = (1 - hop) * 0.25;
    }
    if (mood === "sad") {
        pose.lean = 0.42;
        pose.armL = pose.armR = 0.4;
        pose.elbowL = pose.elbowR = 0.1;
        pose.spreadL = pose.spreadR = 0.08;
        pose.twist = 0;
    }
    if (mood === "dance") {
        const beat = Math.sin(time * 5 + phase);
        pose.armL = 1.5 + beat * 1.2;
        pose.armR = 1.5 - beat * 1.2;
        pose.spreadL = pose.spreadR = 0.6;
        pose.elbowL = pose.elbowR = 0.7;
        pose.legL = Math.max(0, beat) * 0.35;
        pose.legR = Math.max(0, -beat) * 0.35;
        pose.kneeL = Math.max(0, beat) * 0.7;
        pose.kneeR = Math.max(0, -beat) * 0.7;
        pose.lift = Math.abs(beat) * 0.03;
        pose.twist = beat * 0.35;
    }
    return pose;
}


// ======================================= how neon looks =======================================

const neonVertex = `
    varying vec3 tint;
    varying vec3 look;
    varying vec3 side;
    void main() {
        tint = instanceColor;
        vec4 seen = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        look = normalize(-seen.xyz);
        side = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * seen;
    }
`;
// the tube itself: nearly white in the middle, its color at the edge
const tubeFragment = `
    varying vec3 tint;
    varying vec3 look;
    varying vec3 side;
    void main() {
        float middle = max(0.0, dot(normalize(side), normalize(look)));
        gl_FragColor = vec4(mix(tint, vec3(1.0), 0.4 * pow(middle, 4.0)), 1.0);
    }
`;
// a wider, see-through tube around it: the glow
const glowFragment = `
    varying vec3 tint;
    varying vec3 look;
    varying vec3 side;
    void main() {
        float middle = max(0.0, dot(normalize(side), normalize(look)));
        gl_FragColor = vec4(tint, 0.5 * pow(middle, 2.2));
    }
`;
// under the feet: a dark spot so the figure stands out on the bright floor, with a ring in its color
const shadowVertex = `
    varying vec3 tint;
    varying vec2 spot;
    void main() {
        tint = instanceColor;
        spot = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    }
`;
const shadowFragment = `
    varying vec3 tint;
    varying vec2 spot;
    void main() {
        float far = length(spot);
        float line = smoothstep(0.74, 0.8, far) * (1.0 - smoothstep(0.9, 0.96, far));
        float dark = 0.6 * (1.0 - smoothstep(0.55, 1.0, far));
        gl_FragColor = vec4(tint * line, max(line, dark));
    }
`;


// ======================================= people =======================================

type Figure = {
    person: Person;
    position: Vector3;
    path: Vector3[];            // still to walk
    speed: number;
    facing: number;             // 0 = towards the audience
    size: number;
    pose: Pose;
    phase: number;
    color: Color;
    spotKey: string;            // changes when they have to go somewhere else
    tag: Sprite | null;
    tagText: string;
};

export type Figures = {
    show: (picture: StudioPicture) => void;
    update: (now: number, passed: number, camera: Camera) => void;
    positionOf: (ownerId: string) => Vector3 | null;
    redrawText: () => void;
};

export const heroSpot = new Vector3(0, 0, 2.6);

function drawTag(text: string): { texture: CanvasTexture; wide: number } {
    const canvas = document.createElement("canvas");
    const pen = canvas.getContext("2d")!;
    const font = '800 64px "Archivo Variable", Arial, sans-serif';
    pen.font = font;
    canvas.width = Math.ceil(pen.measureText(text).width) + 56;
    canvas.height = 122;
    pen.font = font;
    pen.fillStyle = "#ffffff";
    pen.beginPath();
    pen.roundRect(0, 0, canvas.width, 96, 14);
    pen.moveTo(canvas.width / 2 - 20, 95);
    pen.lineTo(canvas.width / 2, 122);
    pen.lineTo(canvas.width / 2 + 20, 95);
    pen.fill();
    pen.fillStyle = "#03060f";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillText(text, canvas.width / 2, 51);
    return { texture: new CanvasTexture(canvas), wide: canvas.width / canvas.height };
}

export function buildFigures(scene: Scene, calm: boolean, tileHeight: (ownerId: string) => number): Figures {

    // the order matters: spot under the feet, glow, and the tubes on top so they keep their own color
    function layer(shape: BufferGeometry, count: number, vertex: string, fragment: string, solid: boolean, order: number): InstancedMesh {
        const material = new ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: solid });
        const mesh = new InstancedMesh(shape, material, count);
        mesh.setColorAt(0, new Color());        // makes room for the colors
        mesh.frustumCulled = false;
        mesh.renderOrder = order;
        mesh.count = 0;
        scene.add(mesh);
        return mesh;
    }

    const shadows = layer(new CircleGeometry(1, 40), maxPeople, shadowVertex, shadowFragment, false, 1);
    const tubes = layer(new CapsuleGeometry(0.026, boneLength, 4, 10), maxPeople * bonesEach, neonVertex, tubeFragment, true, 3);
    const glows = layer(new CapsuleGeometry(0.085, boneLength, 4, 12), maxPeople * bonesEach, neonVertex, glowFragment, false, 2);
    const heads = layer(new TorusGeometry(0.1, 0.026, 10, 32), maxPeople, neonVertex, tubeFragment, true, 3);
    const headGlows = layer(new TorusGeometry(0.1, 0.075, 10, 32), maxPeople, neonVertex, glowFragment, false, 2);

    const figures = new Map<string, Figure>();
    let picture: StudioPicture | null = null;

    // where this person belongs right now, and how tall they are there
    function goal(person: Person): { spot: Vector3; size: number; facing: number } {
        const count = picture!.owners.length;
        if (person.place === "hero") return { spot: heroSpot, size: 1.75, facing: 0 };
        if (person.place === "winner") return { spot: new Vector3(0, 0, 0.6), size: 2.1, facing: 0 };
        if (person.place === "left") return { spot: podiumSpot(-1), size: 1.8, facing: Math.PI / 2 };
        if (person.place === "right") return { spot: podiumSpot(1), size: 1.8, facing: -Math.PI / 2 };
        const label = picture!.labels.find((entry) => entry.ownerId === person.ownerId);
        const spot = label ? standingSpot(label, count) : new Vector3();
        return { spot: spot, size: Math.min(1.7, cellSize(count).depth * 0.66), facing: 0 };
    }

    function setTag(figure: Figure, text: string): void {
        if (figure.tagText === text && figure.tag !== null === (text !== "")) return;
        if (figure.tag) {
            scene.remove(figure.tag);
            figure.tag.material.map!.dispose();
            figure.tag.material.dispose();
            figure.tag = null;
        }
        figure.tagText = text;
        if (text === "") return;
        const drawn = drawTag(text);
        figure.tag = new Sprite(new SpriteMaterial({ map: drawn.texture, depthTest: false, transparent: true }));
        figure.tag.userData.wide = drawn.wide;
        figure.tag.renderOrder = 6;
        figure.tag.center.set(0.5, 0);
        scene.add(figure.tag);
    }

    function show(next: StudioPicture): void {
        picture = next;
        for (const person of next.people) {
            let figure = figures.get(person.id);
            const target = goal(person);
            const spotKey = person.place + target.spot.x.toFixed(2) + "," + target.spot.z.toFixed(2);
            if (!figure) {
                const phase = (figures.size * 2.4) % 6.28;
                figure = {
                    person: person, position: target.spot.clone(), path: [], speed: 1, facing: target.facing, size: calm ? target.size : 0.01,
                    pose: posture("idle", false, 0, phase), phase: phase, color: new Color(person.color), spotKey: spotKey, tag: null, tagText: "",
                };
                figures.set(person.id, figure);
            } else if (figure.spotKey !== spotKey) {
                const was = figure.person.place;
                const onStage = was === "left" || was === "right";
                const toStage = person.place === "left" || person.place === "right";
                figure.path = [target.spot];
                if (toStage && !onStage) figure.path = rampPath(figure.position, person.place === "left" ? -1 : 1);
                if (onStage && !toStage) figure.path = rampPath(target.spot, was === "left" ? -1 : 1).reverse();
                let length = 0;
                let from = figure.position;
                for (const point of figure.path) {
                    length += from.distanceTo(point);
                    from = point;
                }
                figure.speed = Math.max(1.4, length / (toStage !== onStage ? 3.3 : 1.5));
                figure.spotKey = spotKey;
                if (calm) {
                    figure.position.copy(target.spot);
                    figure.path = [];
                }
            }
            figure.person = person;
            figure.color.set(person.color);
            setTag(figure, person.tag);
        }
    }

    // scratch objects, so nothing has to be thrown away 60 times a second
    const matrix = new Matrix4();
    const turn = new Quaternion();
    const scale = new Vector3();
    const middle = new Vector3();
    const direction = new Vector3();
    const up = new Vector3(0, 1, 0);

    function drawBone(index: number, figure: Figure, from: Vector3, to: Vector3): void {
        direction.subVectors(to, from);
        const length = direction.length();
        turn.setFromUnitVectors(up, direction.divideScalar(length));
        middle.addVectors(from, to).multiplyScalar(0.5);
        scale.set(figure.size, length / boneLength, figure.size);
        matrix.compose(middle, turn, scale);
        tubes.setMatrixAt(index, matrix);
        tubes.setColorAt(index, figure.color);
        glows.setMatrixAt(index, matrix);
        glows.setColorAt(index, figure.color);
    }

    // a limb of two bones, starting at `from`. Everything is turned to where the figure faces
    function limb(from: Vector3, forward: number, bend: number, outward: number, length: number, facing: number): [Vector3, Vector3] {
        const points: Vector3[] = [];
        let start = from;
        for (const angle of [forward, forward + bend]) {
            const x = Math.sin(outward) * length;
            const y = -Math.cos(angle) * Math.cos(outward) * length;
            const z = Math.sin(angle) * Math.cos(outward) * length;
            start = new Vector3(start.x + x * Math.cos(facing) + z * Math.sin(facing), start.y + y, start.z - x * Math.sin(facing) + z * Math.cos(facing));
            points.push(start);
        }
        return [points[0], points[1]];
    }

    function update(now: number, passed: number, camera: Camera): void {
        if (!picture) return;
        const time = calm ? 0 : now / 1000;
        const step = calm ? 1 : 1 - Math.exp(-passed / 90);
        const present = new Set(picture.people.map((person) => person.id));
        let index = 0;

        for (const figure of figures.values()) {
            const leaving = !present.has(figure.person.id);
            const target = goal(figure.person);

            // walking
            let facing = target.facing;
            let toWalk = figure.speed * passed / 1000;
            const walking = figure.path.length > 0 && !leaving;
            while (figure.path.length > 0 && toWalk > 0 && !leaving) {
                const next = figure.path[0];
                const distance = figure.position.distanceTo(next);
                if (distance > 0.02) facing = Math.atan2(next.x - figure.position.x, next.z - figure.position.z);
                if (distance <= toWalk) {
                    figure.position.copy(next);
                    figure.path.shift();
                    toWalk -= distance;
                } else {
                    figure.position.lerp(next, toWalk / distance);
                    toWalk = 0;
                }
            }
            const difference = Math.atan2(Math.sin(facing - figure.facing), Math.cos(facing - figure.facing));
            figure.facing += difference * step;

            // whoever is out sinks through the floor
            figure.size += ((leaving ? 0 : target.size) - figure.size) * (calm ? 1 : 1 - Math.exp(-passed / (leaving ? 350 : 220)));
            if (leaving && !calm) figure.position.y -= passed / 900;
            if (leaving && figure.size < 0.03) {
                setTag(figure, "");
                figures.delete(figure.person.id);
                continue;
            }
            if (index >= maxPeople) break;

            const wanted = posture(leaving ? "sad" : figure.person.mood, walking, time, figure.phase);
            for (const key of Object.keys(wanted) as (keyof Pose)[]) {
                figure.pose[key] += (wanted[key] - figure.pose[key]) * (calm ? 1 : 1 - Math.exp(-passed / 70));
            }
            const pose = figure.pose;
            const size = figure.size;
            const standsOnTile = figure.person.place === "floor" && !walking && !leaving;
            const ground = figure.position.y + (standsOnTile ? tileHeight(figure.person.ownerId) : 0);
            const look = figure.facing + pose.twist;

            // hips are as high as the straightest leg reaches
            const legs = Math.max(Math.cos(pose.legL) + Math.cos(pose.legL - pose.kneeL), Math.cos(pose.legR) + Math.cos(pose.legR - pose.kneeR));
            const hip = new Vector3(figure.position.x, ground + (legs * boneLength + 0.03 + pose.lift) * size, figure.position.z);
            const shoulder = new Vector3(
                hip.x + Math.sin(pose.lean) * Math.sin(figure.facing) * 0.31 * size,
                hip.y + Math.cos(pose.lean) * 0.31 * size,
                hip.z + Math.sin(pose.lean) * Math.cos(figure.facing) * 0.31 * size,
            );
            const base = index * bonesEach;
            drawBone(base, figure, hip, shoulder);
            const bones: [number, number, number, Vector3, number][] = [
                [pose.legL, -pose.kneeL, -0.1, hip, 0.22], [pose.legR, -pose.kneeR, 0.1, hip, 0.22],
                [pose.armL, pose.elbowL, -pose.spreadL, shoulder, 0.17], [pose.armR, pose.elbowR, pose.spreadR, shoulder, 0.17],
            ];
            bones.forEach(([forward, bend, outward, from, length], i) => {
                const [joint, end] = limb(from, forward, bend, outward, length * size, look);
                drawBone(base + 1 + i * 2, figure, from, joint);
                drawBone(base + 2 + i * 2, figure, joint, end);
            });

            // the head is a ring that always turns to the camera
            const head = new Vector3(
                shoulder.x + Math.sin(pose.lean * 1.4) * Math.sin(figure.facing) * 0.13 * size,
                shoulder.y + 0.135 * size,
                shoulder.z + Math.sin(pose.lean * 1.4) * Math.cos(figure.facing) * 0.13 * size,
            );
            matrix.compose(head, camera.quaternion, scale.set(size, size, size));
            for (const mesh of [heads, headGlows]) {
                mesh.setMatrixAt(index, matrix);
                mesh.setColorAt(index, figure.color);
            }

            turn.setFromAxisAngle(direction.set(1, 0, 0), -Math.PI / 2);
            matrix.compose(middle.set(figure.position.x, ground + 0.03, figure.position.z), turn, scale.setScalar(0.24 * size));
            shadows.setMatrixAt(index, matrix);
            shadows.setColorAt(index, figure.color);

            if (figure.tag) {
                const high = Math.max(0.34, 0.2 * size);
                figure.tag.position.set(head.x, head.y + 0.18 * size, head.z);
                figure.tag.scale.set(high * figure.tag.userData.wide, high, 1);
            }
            index++;
        }

        tubes.count = glows.count = index * bonesEach;
        heads.count = headGlows.count = shadows.count = index;
        for (const mesh of [tubes, glows, heads, headGlows, shadows]) {
            mesh.instanceMatrix.needsUpdate = true;
            mesh.instanceColor!.needsUpdate = true;
        }
    }

    function positionOf(ownerId: string): Vector3 | null {
        if (!picture) return null;
        const person = picture.people.find((entry) => entry.ownerId === ownerId);
        return person ? goal(person).spot : null;
    }

    return {
        show: show, update: update, positionOf: positionOf,
        redrawText: () => {
            for (const figure of figures.values()) {
                const text = figure.tagText;
                setTag(figure, "");
                setTag(figure, text);
            }
        },
    };
}
