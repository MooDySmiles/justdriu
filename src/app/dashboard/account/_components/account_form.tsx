"use client";

import { updateUser } from "@/server/account";
import { MdsButton, MdsInput, MdsText } from "@maggioli-design-system/magma-react";
import { useActionState } from "react";
import { type Tables } from "types/database";

export default function AccountForm({
  user,
}: Readonly<{ user: Tables<"profile"> }>) {
  const updateUserWithData = updateUser.bind(null, user);
  const [state, formAction] = useActionState(updateUserWithData, { errors: {} });

  return (
    <form action={formAction} className="flex flex-col gap-y-400">
      <div className="flex flex-col gap-y-200">
        <div className="flex flex-col">
          <MdsText className="font-semibold">Nome</MdsText>
          <MdsInput
            type={"text"}
            name="full_name"
            value={user.full_name ?? ""}
          />
          {state.errors.full_name && (
            <MdsText className="text-status-error">
              {state.errors.full_name}
            </MdsText>
          )}
        </div>
        <div className="flex flex-col">
          <MdsText className="font-semibold">
            Indirizzo consegna preferito
          </MdsText>
          <MdsInput
            type={"text"}
            name="preferred_ship_address"
            value={user.preferred_ship_address ?? ""}
          />
          {state.errors.preferred_ship_address && (
            <MdsText className="text-status-error">
              {state.errors.preferred_ship_address}
            </MdsText>
          )}
        </div>
        <div className="flex flex-col">
          <MdsText className="font-semibold">
            Orario consegna preferito
          </MdsText>
          <MdsInput
            type={"time"}
            name="preferred_ship_hour"
            value={user.preferred_ship_hour?.substring(0,5) ?? ""}
          />
          {state.errors.preferred_ship_hour && (
            <MdsText className="text-status-error">
              {state.errors.preferred_ship_hour}
            </MdsText>
          )}
        </div>
        <div className="flex flex-col">
          <MdsText className="font-semibold">Telefono</MdsText>
          <MdsInput type={"tel"} name="phone" value={user.phone ?? ""} />
          <MdsText variant={"info"} typography={"detail"}>
            Proposto quando apri una comanda: finisce nel messaggio per il
            locale.
          </MdsText>
          {state.errors.phone && (
            <MdsText className="text-status-error">{state.errors.phone}</MdsText>
          )}
        </div>
      </div>
      <MdsButton className="self-end">Salva</MdsButton>
    </form>
  );
}
