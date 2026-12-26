// The sounds of the studio, calculated as waves: a crowd, the music under a duel, and a hit when the light lands.
// No sound files, so nobody has to download anything. Every wave is a list of numbers between -1 and 1.

const highest = 0.9;            // the loudest point of every wave
const tau = Math.PI * 2;

// Louder waves are made softer and softer ones louder, so they all fit
function fit(wave: Float32Array): Float32Array<ArrayBuffer> {
    let peak = 0;
    for (const value of wave) peak = Math.max(peak, Math.abs(value));
    return Float32Array.from(wave, (value) => value / peak * highest);
}

const noise = () => Math.random() * 2 - 1;
const between = (low: number, high: number) => low + Math.random() * (high - low);

// Lets through only the noise around one pitch. A narrow width rings longer
function resonator(pitch: number, width: number, rate: number): (value: number) => number {
    const fade = Math.exp(-Math.PI * width / rate);
    const turn = 2 * fade * Math.cos(tau * pitch / rate);
    let last = 0;
    let older = 0;
    return (value) => {
        const next = value * (1 - fade) + turn * last - fade * fade * older;
        older = last;
        last = next;
        return next;
    };
}

type Note = { start: number; length: number; pitch: number; loud: number; harmonics: number };

// A plucked note: starts at once and dies away. What sticks out at the end continues at the start, so a loop has no gap
function addNote(wave: Float32Array, rate: number, { start, length, pitch, loud, harmonics }: Note): void {
    const first = Math.round(start * rate);
    const count = Math.round(length * rate);
    for (let i = 0; i < count; i++) {
        const time = i / rate;
        const volume = loud * Math.min(1, time / 0.005) * (1 - i / count) ** 2;
        let value = 0;
        for (let harmonic = 1; harmonic <= harmonics; harmonic++) value += Math.sin(tau * pitch * harmonic * time) / harmonic;
        wave[(first + i) % wave.length] += value * volume;
    }
}

// A low drum: the pitch falls while it dies away
function addThump(wave: Float32Array, rate: number, start: number, loud: number): void {
    const first = Math.round(start * rate);
    const count = Math.round(0.22 * rate);
    let turn = 0;
    for (let i = 0; i < count; i++) {
        turn += (70 + 90 * Math.exp(-i / rate / 0.03)) / rate;
        wave[(first + i) % wave.length] += Math.sin(tau * turn) * loud * (1 - i / count) ** 2;
    }
}


// ======================================= the crowd =======================================

// Many hands, and below them the roar of a full studio
export function cheerWave(seconds: number, rate: number): Float32Array<ArrayBuffer> {
    const wave = new Float32Array(Math.round(seconds * rate));
    const loudness = (time: number) => Math.min(1, time / 0.3) * Math.min(1, (seconds - time) / (seconds * 0.6));

    const clapLength = Math.round(0.03 * rate);
    for (let clap = 0; clap < seconds * 170; clap++) {
        const start = Math.floor(Math.random() * (wave.length - clapLength));
        const hands = resonator(between(800, 2300), 260, rate);
        const loud = between(0.3, 1) * loudness(start / rate);
        for (let i = 0; i < clapLength; i++) wave[start + i] += hands(i < clapLength / 10 ? noise() : 0) * loud * 5;
    }

    const mouths = [resonator(480, 260, rate), resonator(950, 380, rate), resonator(1500, 500, rate)];
    const waves = mouths.map(() => ({ speed: between(2, 5), start: between(0, tau) }));     // it swells, never the same everywhere
    for (let i = 0; i < wave.length; i++) {
        const time = i / rate;
        const breath = noise();
        let roar = 0;
        mouths.forEach((mouth, m) => { roar += mouth(breath) * (0.7 + 0.3 * Math.sin(time * waves[m].speed + waves[m].start)); });
        wave[i] = Math.tanh((wave[i] + roar * 0.35) * loudness(time));
    }
    return fit(wave);
}

// "Oooh": fourteen people who all saw how close it was
export function oohWave(rate: number): Float32Array<ArrayBuffer> {
    const seconds = 1.2;
    const wave = new Float32Array(Math.round(seconds * rate));
    const near = (pitch: number, center: number, width: number) => 1 / (1 + ((pitch - center) / width) ** 2);

    for (let voice = 0; voice < 14; voice++) {
        const pitch = voice % 2 === 0 ? between(115, 165) : between(195, 260);
        const start = between(0, 0.12);
        const length = seconds - start;
        const count = Math.round(length * rate) - 1;
        const first = Math.round(start * rate);
        // the shape of the mouth makes some harmonics louder, these two pitches together sound like "oo"
        const harmonics = Array.from({ length: 6 }, (_, i) => near(pitch * (i + 1), 330, 110) + 0.5 * near(pitch * (i + 1), 820, 130));
        let turn = Math.random();
        for (let i = 0; i < count; i++) {
            const time = i / rate;
            const slide = 1 + 0.07 * Math.sin(Math.PI * Math.min(1, time / 0.5)) - 0.16 * (time / length) ** 2;     // up a little, then down
            turn += pitch * slide / rate;
            const volume = Math.min(1, time / 0.14) * Math.min(1, (length - time) / 0.5);
            let value = 0;
            for (let h = 0; h < harmonics.length; h++) value += Math.sin(tau * turn * (h + 1)) * harmonics[h];
            wave[first + i] += value * volume;
        }
    }
    return fit(wave);
}


// ======================================= music =======================================

const step = 0.3;               // seconds, half a beat
const loopSteps = 16;
export const loopSeconds = step * loopSteps;

// The loop under every duel: a pulse that keeps walking, with a heartbeat below it
export function pulseWave(rate: number): Float32Array<ArrayBuffer> {
    const wave = new Float32Array(Math.round(loopSeconds * rate));
    const pitches = [110, 110, 110, 110, 110, 110, 130.8, 123.5, 110, 110, 110, 110, 110, 110, 103.8, 98];
    pitches.forEach((pitch, i) => {
        addNote(wave, rate, { start: i * step, length: 0.28, pitch: pitch, loud: i % 2 === 0 ? 0.8 : 0.5, harmonics: 6 });
        if (i % 4 === 0) addThump(wave, rate, i * step, 1.4);
        if (i % 4 === 1) addThump(wave, rate, i * step - 0.06, 0.9);
    });
    return fit(wave);
}

// Comes on top of it in the last ten seconds: two high notes that don't fit together, four times as fast
export function hurryWave(rate: number): Float32Array<ArrayBuffer> {
    const wave = new Float32Array(Math.round(loopSeconds * rate));
    for (let i = 0; i < loopSteps * 2; i++) {
        const start = i * step / 2;
        addNote(wave, rate, { start: start, length: 0.13, pitch: 659.3, loud: i % 4 === 0 ? 1 : 0.6, harmonics: 3 });
        addNote(wave, rate, { start: start, length: 0.13, pitch: i % 8 < 4 ? 698.5 : 740, loud: 0.6, harmonics: 3 });
        if (i % 2 === 0) addThump(wave, rate, start, 0.8);
    }
    return fit(wave);
}

// The light has landed on somebody
export function landedWave(rate: number): Float32Array<ArrayBuffer> {
    const wave = new Float32Array(Math.round(1.3 * rate));
    for (const pitch of [220, 277.2, 329.6, 440]) addNote(wave, rate, { start: 0, length: 1.25, pitch: pitch, loud: 0.5, harmonics: 7 });
    addThump(wave, rate, 0, 2);
    return fit(wave);
}
