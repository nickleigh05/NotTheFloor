// What StudioView.tsx tells the 3D studio. The studio knows nothing about the rules, it only shows this.

import type { Block, SquareLook } from "../floorLayout.ts";
import type { QuestionView } from "../../../shared/protocol.ts";

export type Label = { ownerId: string; category: string; player: string; color: string; isMe: boolean; look: SquareLook; block: Block };

export type Mood = "idle" | "ready" | "cheer" | "sad" | "dance";

export type Person = {
    id: string;                 // always "me" for yourself, so you stay the same figure from home screen to podium
    color: string;
    tag: string;                // floats above the head, "" = nothing
    place: "hero" | "floor" | "left" | "right" | "winner";       // left and right = the two sides of the podium
    ownerId: string;            // whose territory they stand on
    mood: Mood;
};

export type ShotName = "home" | "lobby" | "floor" | "pick" | "spotlight" | "walk" | "duel" | "result" | "champion";

export type ScreenContent =
    | { type: "logo" }
    | { type: "title"; small: string; big: string; note: string; emoji: boolean; golden?: boolean }
    | { type: "question"; question: QuestionView; isAlbum: boolean }
    | { type: "wait"; seconds: number; answer: string };

export type StudioPicture = {
    roomCode: string;           // "" on the home screen
    owners: string[];           // one for every square, "" = nobody yet
    looks: SquareLook[];
    labels: Label[];            // one for every territory
    flipDelay: number;          // ms before captured squares turn over, so the camera can get there first
    swapped?: string[];         // these two just swapped categories, so their squares turn over
    people: Person[];
    shot: ShotName;
    focus: string[];            // for the shots "pick" and "spotlight": whose squares to look at
    active: "left" | "right" | null;        // which side of the podium is lit
    activeIsMe: boolean;
    myMove: boolean;            // the strip lights turn yellow
    screen: ScreenContent;
};

export type Studio = {
    show: (picture: StudioPicture) => void;
    rest: (resting: boolean) => void;       // stops drawing, to save the battery
    onPick: (callback: ((ownerId: string) => void) | null) => void;
};
