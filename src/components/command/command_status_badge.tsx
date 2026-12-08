import { type CommandState } from "@/utils/command_state";
import { MdsBadge } from "@maggioli-design-system/magma-react";

/**
 * Green while colleagues can choose, orange when the organizer has to send it,
 * blue once sent. The strong tone marks the states that wait for someone.
 */
export default function CommandStatusBadge({
  state,
}: Readonly<{ state: CommandState }>) {
  if (state === "sent")
    return (
      <MdsBadge variant="info" tone="weak">
        Inviata
      </MdsBadge>
    );
  if (state === "closed")
    return (
      <MdsBadge variant="orange" tone="strong">
        Chiusa
      </MdsBadge>
    );
  return (
    <MdsBadge variant="success" tone="strong">
      Aperta
    </MdsBadge>
  );
}
