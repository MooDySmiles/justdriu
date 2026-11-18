/**
 * Text typed in an MdsInput: the event value can also be a File or FormData,
 * which text inputs never send.
 */
export function inputText(event: { detail: { value?: unknown } }) {
  return typeof event.detail.value === "string" ? event.detail.value : "";
}
