import { MdsBadge } from "@maggioli-design-system/magma-react";
import { type Enums } from "types/database";

export default function CommandStatusBadge({
  status,
}: Readonly<{ status: Enums<"command_status"> }>) {
  return status === "sent" ? (
    <MdsBadge variant="success">Inviata</MdsBadge>
  ) : (
    <MdsBadge variant="warning">Aperta</MdsBadge>
  );
}
