// The camera operator. A shot says from which direction to look and what must be in the picture. From that we work out
// where the camera has to stand, for any screen size. The overlay leaves a free area (the element .view) and everything
// that matters is placed inside it. Changing shots is a smooth crane move.

import { PerspectiveCamera, Vector3 } from "three";
import { floorDepth, floorWidth, podium, screenSize, stageHeight } from "./set.ts";
import { cellSize } from "./tiles.ts";
import { heroSpot, type Figures } from "./figures.ts";
import type { StudioPicture } from "./types.ts";

type Shot = {
    turn: number;               // 0 = from the audience, positive = from the right
    rise: number;               // how far above, in radians
    points: Vector3[];          // must all be visible
    moveMs: number;
    drift: number;              // how far the camera slowly swings from side to side
    fov: number;
};

type Placement = { position: Vector3; target: Vector3; shiftX: number; shiftY: number; fov: number };

type View = { left: number; top: number; width: number; height: number };

function box(x: number, y: number, z: number, sizeX: number, sizeY: number, sizeZ: number): Vector3[] {
    const points: Vector3[] = [];
    for (const dx of [-sizeX / 2, sizeX / 2]) {
        for (const dy of [0, sizeY]) {
            for (const dz of [-sizeZ / 2, sizeZ / 2]) points.push(new Vector3(x + dx, y + dy, z + dz));
        }
    }
    return points;
}

function squaresOf(picture: StudioPicture): Vector3[] {
    const cell = cellSize(picture.owners.length);
    const points: Vector3[] = [];
    picture.owners.forEach((owner, i) => {
        if (!picture.focus.includes(owner)) return;
        const x = (i % cell.across + 0.5) * cell.width - floorWidth / 2;
        const z = (Math.floor(i / cell.across) + 0.5) * cell.depth - floorDepth / 2;
        for (const point of box(x, 0, z, cell.width, 1.7, cell.depth)) points.push(point);
    });
    return points;
}

function planShot(picture: StudioPicture, figures: Figures, tall: boolean, small: boolean): Shot {
    const wholeFloor = box(0, 0, 0, floorWidth + 0.4, 0.4, floorDepth + 0.4).concat(box(0, 0, -floorDepth / 2 + 1, floorWidth - 1, 1.9, 0));     // and the heads at the back
    const giantScreen = box(0, screenSize.bottom - 0.5, screenSize.z, screenSize.width + 2, screenSize.height + 1, 0);
    // a tall phone looks from higher up, so the squares stay big enough to tap
    const floorRise = tall ? 1.12 : 0.78;
    const floorFov = tall ? 24 : 34;           // from further away the back of the floor stays as wide as the front

    switch (picture.shot) {
        case "home":
            return {
                turn: 0, rise: 0.05, moveMs: 1800, drift: 0.09, fov: 34,
                points: box(heroSpot.x, 0, heroSpot.z, 3.2, 2.7, 0.5).concat(tall ? [] : box(0, 3, screenSize.z, 9, 6, 0)),
            };
        case "lobby":
            return { turn: 0, rise: tall ? 0.8 : 0.52, points: wholeFloor.concat(box(0, 0, 0, floorWidth, 1.6, floorDepth)), moveMs: 1800, drift: 0.12, fov: 34 };
        case "floor":
            return { turn: 0, rise: floorRise, points: wholeFloor, moveMs: 1700, drift: tall ? 0.02 : 0.05, fov: floorFov };
        case "pick": {
            const points = squaresOf(picture);
            return { turn: 0, rise: floorRise, points: points.length > 0 ? points : wholeFloor, moveMs: 1300, drift: 0.015, fov: floorFov };
        }
        case "spotlight": {
            const spot = figures.positionOf(picture.focus[0]) ?? new Vector3();
            return { turn: spot.x > 0 ? 0.35 : -0.35, rise: 0.3, points: box(spot.x, 0, spot.z, 2.6, 3, 1), moveMs: 1000, drift: 0.05, fov: 34 };
        }
        case "walk":        // follows them up the ramps: the whole crescent from the side
            return { turn: -0.55, rise: 0.3, points: box(0, 0, -4, 14, 4, 13), moveMs: 1500, drift: 0.12, fov: 38 };
        case "duel":
            // on a phone the question is what counts, so there the giant screen fills the picture
            if (small) return { turn: 0, rise: 0.012, points: box(0, screenSize.bottom - 0.4, screenSize.z, screenSize.width + 0.7, screenSize.height + 0.8, 0), moveMs: 1700, drift: 0, fov: 34 };
            return { turn: 0, rise: 0.012, points: giantScreen.concat(box(0, stageHeight - 0.1, podium.z, 5, 0.5, 0.5)), moveMs: 1700, drift: 0.022, fov: 34 };
        case "result": {
            const x = picture.active === "right" ? 2.05 : -2.05;
            return { turn: x > 0 ? 0.42 : -0.42, rise: 0.04, points: box(x, stageHeight - 0.1, podium.z, 3.6, 3, 1), moveMs: 1100, drift: 0.06, fov: 36 };
        }
        case "champion":
            return { turn: 0, rise: 0.2, points: box(0, 0, 0.6, 4.6, 3.4, 2), moveMs: 2400, drift: 0.6, fov: 38 };
    }
}

type CameraOperator = {
    camera: PerspectiveCamera;
    direct: (picture: StudioPicture) => void;
    update: (now: number, width: number, height: number, view: View) => void;
};

export function createCamera(figures: Figures, calm: boolean): CameraOperator {

    const camera = new PerspectiveCamera(34, 1, 0.1, 120);
    let picture: StudioPicture | null = null;
    let shot: Shot | null = null;
    let plannedShot = "";           // which shot and screen size we stand ready for
    let plannedSize = "";
    let from: Placement | null = null;
    let to: Placement | null = null;
    let current: Placement | null = null;
    let moveStart = 0;
    let moveMs = 0;
    let drift = 0;

    // Steps back until everything fits in the free area, then slides the picture so it sits in the middle of that area
    function place(plan: Shot, width: number, height: number, view: View): Placement {
        const low = new Vector3(Infinity, Infinity, Infinity);
        const high = new Vector3(-Infinity, -Infinity, -Infinity);
        for (const point of plan.points) {
            low.min(point);
            high.max(point);
        }
        const target = low.add(high).multiplyScalar(0.5);
        const direction = new Vector3(Math.sin(plan.turn) * Math.cos(plan.rise), Math.sin(plan.rise), Math.cos(plan.turn) * Math.cos(plan.rise));
        const spaceX = view.width / width;
        const spaceY = view.height / height;
        camera.fov = plan.fov;
        camera.aspect = width / height;
        let near = 1;
        let far = 90;
        let middleX = 0;
        let middleY = 0;
        const point = new Vector3();
        for (let step = 0; step < 24; step++) {
            const distance = (near + far) / 2;
            camera.position.copy(target).addScaledVector(direction, distance);
            camera.lookAt(target);
            camera.updateProjectionMatrix();
            camera.updateMatrixWorld();
            let left = Infinity;
            let right = -Infinity;
            let bottom = Infinity;
            let top = -Infinity;
            let behind = false;
            for (const original of plan.points) {
                point.copy(original).applyMatrix4(camera.matrixWorldInverse);
                if (point.z > -0.5) behind = true;
                point.applyMatrix4(camera.projectionMatrix);
                left = Math.min(left, point.x);
                right = Math.max(right, point.x);
                bottom = Math.min(bottom, point.y);
                top = Math.max(top, point.y);
            }
            middleX = (left + right) / 2;
            middleY = (bottom + top) / 2;
            const fits = !behind && (right - left) / 2 <= spaceX * 0.97 && (top - bottom) / 2 <= spaceY * 0.97;
            if (fits) far = distance;
            else near = distance;
        }
        const viewX = (view.left * 2 + view.width) / width - 1;
        const viewY = 1 - (view.top * 2 + view.height) / height;
        return { position: camera.position.clone(), target: target, shiftX: viewX - middleX, shiftY: viewY - middleY, fov: plan.fov };
    }

    function direct(next: StudioPicture): void {
        picture = next;
    }

    function update(now: number, width: number, height: number, view: View): void {
        if (!picture || width === 0 || height === 0 || view.width < 20 || view.height < 20) return;
        const tall = view.width / view.height < 1.1;
        const name = [picture.shot, picture.focus.join(), picture.shot === "result" ? picture.active : "", picture.owners.length].join("|");
        const size = [width, height, view.left, view.top, view.width, view.height].map(Math.round).join();
        if (plannedShot !== name || plannedSize !== size) {
            const newShot = plannedShot !== name;
            plannedShot = name;
            plannedSize = size;
            shot = planShot(picture, figures, tall, width <= 700 || height <= 520);
            from = current;
            to = place(shot, width, height, view);
            moveStart = now;
            moveMs = calm || from === null ? 0 : newShot ? shot.moveMs : 350;      // the screen only changed size
        }
        if (!to || !shot) return;

        const part = moveMs === 0 ? 1 : Math.min(1, (now - moveStart) / moveMs);
        const eased = part < 0.5 ? 4 * part * part * part : 1 - Math.pow(-2 * part + 2, 3) / 2;
        if (from === null || part === 1) {
            current = { position: to.position.clone(), target: to.target.clone(), shiftX: to.shiftX, shiftY: to.shiftY, fov: to.fov };
        } else {
            const mix = (a: number, b: number) => a + (b - a) * eased;
            current = {
                position: from.position.clone().lerp(to.position, eased), target: from.target.clone().lerp(to.target, eased),
                shiftX: mix(from.shiftX, to.shiftX), shiftY: mix(from.shiftY, to.shiftY), fov: mix(from.fov, to.fov),
            };
            // like a crane: up and over instead of straight through
            current.position.y += Math.sin(eased * Math.PI) * from.position.distanceTo(to.position) * 0.12;
        }

        drift += ((calm ? 0 : shot.drift) - drift) * 0.02;
        const angle = Math.sin(now / 5200) * drift;
        const x = current.position.x - current.target.x;
        const z = current.position.z - current.target.z;
        camera.fov = current.fov;
        camera.aspect = width / height;
        camera.position.set(
            current.target.x + x * Math.cos(angle) + z * Math.sin(angle), current.position.y,
            current.target.z - x * Math.sin(angle) + z * Math.cos(angle),
        );
        camera.lookAt(current.target);
        camera.updateProjectionMatrix();
        camera.projectionMatrix.elements[8] -= current.shiftX;
        camera.projectionMatrix.elements[9] -= current.shiftY;
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
        camera.updateMatrixWorld();
    }

    return { camera: camera, direct: direct, update: update };
}
