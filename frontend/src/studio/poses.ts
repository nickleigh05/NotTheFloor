// How a stick figure stands, walks, cheers, sulks and dances. Only angles, the drawing is in figures.ts.

import type { Mood } from "./types.ts";

// Angles in radians. arm and leg: 0 = hanging down, positive = forward, pi = straight up
export type Pose = {
    legL: number; legR: number; kneeL: number; kneeR: number;
    armL: number; armR: number; spreadL: number; spreadR: number; elbowL: number; elbowR: number;
    lean: number; lift: number; twist: number;
};

export function posture(mood: Mood, walking: boolean, time: number, phase: number): Pose {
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
