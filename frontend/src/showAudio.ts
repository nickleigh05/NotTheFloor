// Plays the crowd and the music. The waves are calculated once and then used again, so a long game costs nothing extra.

import type { Crowd } from "./showLines.ts";
import { unlockSound } from "./sound.ts";
import { cheerWave, hurryWave, landedWave, oohWave, pulseWave } from "./waves.ts";

const rate = 24000;             // numbers per second. Enough for a crowd, and half the work
const buildUpMs = 10000;        // the music gets more nervous in the last ten seconds of a clock

type Sound = Crowd | "landed" | "pulse" | "hurry";

const waves: Record<Sound, () => Float32Array<ArrayBuffer>> = {
    cheer: () => cheerWave(3, rate),
    party: () => cheerWave(6, rate),
    ooh: () => oohWave(rate),
    landed: () => landedWave(rate),
    pulse: () => pulseWave(rate),
    hurry: () => hurryWave(rate),
};

const volumes: Record<Sound, number> = { cheer: 0.3, party: 0.4, ooh: 0.22, landed: 0.25, pulse: 0.13, hurry: 0.15 };

const buffers = new Map<Sound, AudioBuffer>();

function bufferOf(speaker: AudioContext, sound: Sound): AudioBuffer {
    const ready = buffers.get(sound);
    if (ready) return ready;
    const wave = waves[sound]();
    const buffer = speaker.createBuffer(1, wave.length, rate);
    buffer.copyToChannel(wave, 0);
    buffers.set(sound, buffer);
    return buffer;
}

// null = the browser doesn't allow sound yet. Then skip it, otherwise everything you missed plays at your first tap
function openSpeaker(): AudioContext | null {
    const speaker = unlockSound();
    return speaker && speaker.state === "running" ? speaker : null;
}

// Calculating takes a moment, so do it one by one while the light hops over the floor and not when your clock starts
export function prepareSounds(): void {
    const speaker = openSpeaker();
    const missing = (Object.keys(waves) as Sound[]).find((sound) => !buffers.has(sound));
    if (!speaker || !missing) return;
    bufferOf(speaker, missing);
    setTimeout(prepareSounds, 100);
}


type Player = { source: AudioBufferSourceNode; volume: GainNode };

function start(speaker: AudioContext, sound: Sound, loud: number): Player {
    const source = speaker.createBufferSource();
    const volume = speaker.createGain();
    source.buffer = bufferOf(speaker, sound);
    volume.gain.value = loud;
    source.connect(volume).connect(speaker.destination);
    source.onended = () => volume.disconnect();
    source.start();
    return { source: source, volume: volume };
}

// Cutting a sound off gives a click, so let it fade for a moment you can't hear
function stop({ source, volume }: Player): void {
    const now = volume.context.currentTime;
    volume.gain.cancelScheduledValues(now);
    volume.gain.setTargetAtTime(0, now, 0.01);
    source.stop(now + 0.05);
}


// ======================================= short sounds =======================================

let playing: Player | null = null;

// One at a time: the newest is the one that matters
export function playOnce(sound: Crowd | "landed"): void {
    const speaker = openSpeaker();
    if (!speaker) return;
    stopCrowd();
    playing = start(speaker, sound, volumes[sound]);
}

export function stopCrowd(): void {
    if (playing) stop(playing);
    playing = null;
}


// ======================================= music =======================================

let music: { pulse: Player; hurry: Player } | null = null;

function startLoop(speaker: AudioContext, sound: "pulse" | "hurry"): Player {
    const player = start(speaker, sound, 0);
    player.source.loop = true;
    return player;
}

// Goes to `calm` now, and from the last ten seconds on slowly to `tense`
function follow(value: AudioParam, speaker: AudioContext, calm: number, tense: number, msLeft: number): void {
    const now = speaker.currentTime;
    const startsIn = Math.max(0.2, (msLeft - buildUpMs) / 1000);
    const already = Math.min(1, Math.max(0, 1 - msLeft / buildUpMs));
    const level = calm + (tense - calm) * already;
    const current = value.value;
    value.cancelScheduledValues(now);
    value.setValueAtTime(current, now);
    value.linearRampToValueAtTime(level, now + 0.2);
    value.setValueAtTime(level, now + startsIn);
    value.linearRampToValueAtTime(tense, now + Math.max(startsIn + 0.1, msLeft / 1000));
}

// msLeft = what is left on the clock that runs now. Call it again whenever that changes, the music itself just goes on
export function playMusic(msLeft: number): void {
    const speaker = openSpeaker();
    if (!speaker) return stopMusic();
    music = music ?? { pulse: startLoop(speaker, "pulse"), hurry: startLoop(speaker, "hurry") };
    follow(music.pulse.volume.gain, speaker, volumes.pulse, volumes.pulse * 1.8, msLeft);
    follow(music.hurry.volume.gain, speaker, 0, volumes.hurry, msLeft);
    follow(music.pulse.source.playbackRate, speaker, 1, 1.2, msLeft);
    follow(music.hurry.source.playbackRate, speaker, 1, 1.2, msLeft);
}

export function stopMusic(): void {
    if (!music) return;
    stop(music.pulse);
    stop(music.hurry);
    music = null;
}
