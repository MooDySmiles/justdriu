/** Message to show once on the next page, e.g. after an action that redirects */
export type Flash = {
  symbol?: string;
  messages: string[];
};

const KEY = "flash";

/** Keeps the message for the next page. The storage can be blocked: then nothing is shown. */
export function setFlash(flash: Flash) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(flash));
  } catch {}
}

export function clearFlash() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
}

/** Reads the pending message and forgets it, so a reload does not show it again */
export function takeFlash(): Flash | undefined {
  try {
    const value = sessionStorage.getItem(KEY);
    if (!value) return undefined;
    sessionStorage.removeItem(KEY);
    const flash = JSON.parse(value) as Flash;
    return Array.isArray(flash.messages) && flash.messages.length > 0
      ? flash
      : undefined;
  } catch {
    return undefined;
  }
}
