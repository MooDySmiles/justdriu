import { type Tables } from "types/database";
import { appTime, orderDeadline } from "./date";

/**
 * What a command shows as its status. "closed" is not stored: it is an open
 * command whose deadline to choose is passed, not sent yet.
 */
export type CommandState = "open" | "closed" | "sent";

export function commandState(
  command: Pick<Tables<"command">, "status" | "delivery_datetime" | "end_hour">,
): CommandState {
  if (command.status === "sent") return "sent";
  const deadline = orderDeadline(command.delivery_datetime, command.end_hour);
  return deadline?.isBefore(appTime()) ? "closed" : "open";
}
