"use client";

import { inputText } from "@/utils/mds_input";
import { MdsButton, MdsInput } from "@maggioli-design-system/magma-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

/** Starts an order for a colleague without access: it is saved when its dishes are chosen. */
export default function GuestOrderForm({
  commandId,
}: Readonly<{ commandId: number }>) {
  const router = useRouter();
  const [name, setName] = useState("");

  return (
    <form
      className="flex flex-wrap items-end gap-200"
      onSubmit={(event) => {
        event.preventDefault();
        const guest = name.trim();
        if (!guest) return;
        router.push(
          `/dashboard/command/${commandId}/order?guest=${encodeURIComponent(guest)}`,
        );
      }}
    >
      <MdsInput
        className="min-w-4000 flex-1"
        type="text"
        placeholder="Ordina per un collega senza accesso"
        maxlength={40}
        value={name}
        onMdsInputChange={(event) => setName(inputText(event))}
      />
      <MdsButton
        type="submit"
        variant="light"
        icon="mi/outline/person-add"
        label="Aggiungi"
      />
    </form>
  );
}
