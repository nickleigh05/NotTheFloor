// Sending something to other people: the share menu of a phone, or copying it on a computer.

// Phones have their own share menu, with your chats in it
export const canShare = navigator.share !== undefined && window.matchMedia("(pointer: coarse)").matches;

// Says what happened, "blocked" = browsers only allow copying on secure addresses
export async function shareText(text: string, url: string): Promise<"shared" | "copied" | "blocked"> {
    if (canShare) {
        await navigator.share({ text: text, url: url }).catch(() => {});       // closed the menu
        return "shared";
    }
    if (!navigator.clipboard) return "blocked";
    return navigator.clipboard.writeText(text + "\n" + url).then(() => "copied" as const, () => "blocked" as const);
}
