"use client";

import FormField, { RequiredLegend } from "@/components/form_field";
import { updateUser } from "@/server/account";
import { submitWithoutReset, useFormValues } from "@/utils/form";
import {
  MdsButton,
  MdsInput,
  MdsText,
} from "@maggioli-design-system/magma-react";
import { useActionState } from "react";
import { type Tables } from "types/database";

export default function AccountForm({
  user,
}: Readonly<{ user: Tables<"profile"> }>) {
  const updateUserWithData = updateUser.bind(null, user);
  const [state, formAction, pending] = useActionState(updateUserWithData, {
    errors: {},
  });
  const { input } = useFormValues({
    full_name: user.full_name ?? "",
    preferred_ship_address: user.preferred_ship_address ?? "",
    preferred_ship_hour: user.preferred_ship_hour?.substring(0, 5) ?? "",
    phone: user.phone ?? "",
  });

  return (
    <form
      onSubmit={submitWithoutReset(formAction)}
      className="flex flex-col gap-y-400 rounded-xl border border-solid border-tone-neutral-08 p-600"
    >
      <MdsText variant={"title"} typography={"h3"}>
        Il tuo profilo
      </MdsText>
      <RequiredLegend />

      <FormField label="Nome" required error={state.errors.full_name}>
        <MdsInput type={"text"} {...input("full_name")} />
      </FormField>
      <FormField
        label="Indirizzo di consegna preferito"
        required
        error={state.errors.preferred_ship_address}
      >
        <MdsInput type={"text"} {...input("preferred_ship_address")} />
      </FormField>
      <FormField
        label="Orario di consegna preferito"
        required
        error={state.errors.preferred_ship_hour}
      >
        <MdsInput type={"time"} {...input("preferred_ship_hour")} />
      </FormField>
      <FormField
        label="Telefono"
        error={state.errors.phone}
        hint="Proposto quando apri una comanda: finisce nel messaggio per il locale."
      >
        <MdsInput type={"tel"} {...input("phone")} />
      </FormField>

      <MdsButton className="self-start" disabled={pending}>
        Salva
      </MdsButton>
    </form>
  );
}
