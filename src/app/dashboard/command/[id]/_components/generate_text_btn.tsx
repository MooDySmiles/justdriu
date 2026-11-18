"use client";

import { MdsButton } from "@maggioli-design-system/magma-react";
import { type Tables } from "types/database";

export default function GenerateTextBtn({
  user,
  command,
}: Readonly<{
  user: Tables<"profile">;
  command: Tables<"command">;
}>) {
  const generateText = () => {
    console.warn("TODO testo comanda da inviare", user, command);
  };

  return <MdsButton onClick={() => generateText()}>Copia comanda</MdsButton>;
}
