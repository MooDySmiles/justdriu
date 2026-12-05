"use client";

import { saveCommand } from "@/server/commands";
import { getFoodProviders } from "@/server/food_provider";
import { PAYMENT_LABELS } from "@/utils/command_message";
import { appTime } from "@/utils/date";
import {
  MdsButton,
  MdsInput,
  MdsInputSelect,
  MdsText,
} from "@maggioli-design-system/magma-react";
import FormField, { RequiredLegend } from "@/components/form_field";
import { submitWithoutReset, useFormValues } from "@/utils/form";
import { getUserProfile } from "@utils/supabase/api/user";
import { createClient } from "@utils/supabase/client";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { type Tables } from "types/database";

const DEFAULT_DELIVERY_TIME = "13:00";

export default function NewCommandPage() {
  const [foodProviders, setFoodProviders] =
    useState<Tables<"food_provider">[]>();
  const [state, formAction, pending] = useActionState(saveCommand, {
    errors: {},
  });

  const today = appTime().format("YYYY-MM-DD");
  const { setValues, input, select } = useFormValues({
    commandFoodProvider: "",
    commandDate: today,
    commandTime: DEFAULT_DELIVERY_TIME,
    endHour: "11:30",
    paymentMethod: "satispay",
    commandAddress: "",
    contactPhone: "",
  });

  useEffect(() => {
    const client = createClient();

    void getUserProfile(client).then(({ data: user }) => {
      if (!user) throw new Error("Unauthorized");

      // the profile proposes hour, address and phone, without overwriting what was typed
      setValues((current) => ({
        ...current,
        commandTime:
          current.commandTime === DEFAULT_DELIVERY_TIME
            ? (user.preferred_ship_hour?.substring(0, 5) ?? current.commandTime)
            : current.commandTime,
        commandAddress:
          current.commandAddress || (user.preferred_ship_address ?? ""),
        contactPhone: current.contactPhone || (user.phone ?? ""),
      }));
    });
    void getFoodProviders().then((providers) => {
      setFoodProviders(providers);
      setValues((current) => ({
        ...current,
        commandFoodProvider:
          current.commandFoodProvider || String(providers[0]?.id ?? ""),
      }));
    });
  }, [setValues]);

  return (
    <form
      onSubmit={submitWithoutReset(formAction)}
      className="flex flex-col gap-y-400 rounded-md border border-solid border-border-muted bg-surface-raised p-600"
    >
      <MdsText variant={"title"} typography={"h3"}>
        Nuova comanda
      </MdsText>
      <RequiredLegend />

      <FormField
        label="Locale"
        required
        error={state.errors.commandFoodProvider}
      >
        <MdsInputSelect {...select("commandFoodProvider")}>
          {foodProviders?.map((foodProvider) => (
            <option key={foodProvider.id} value={foodProvider.id}>
              {foodProvider.name}
            </option>
          ))}
        </MdsInputSelect>
      </FormField>

      <div className="grid grid-cols-2 gap-400 max-tablet:grid-cols-1">
        <FormField label="Giorno" required error={state.errors.commandDate}>
          <MdsInput type={"date"} min={today} {...input("commandDate")} />
        </FormField>
        <FormField
          label="Consegna alle"
          required
          error={state.errors.commandTime}
        >
          <MdsInput type={"time"} {...input("commandTime")} />
        </FormField>
        <FormField
          label="Scelte entro le"
          required
          error={state.errors.endHour}
        >
          <MdsInput type={"time"} {...input("endHour")} />
        </FormField>
        <FormField
          label="Pagamento"
          required
          error={state.errors.paymentMethod}
        >
          <MdsInputSelect {...select("paymentMethod")}>
            {Object.entries(PAYMENT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </MdsInputSelect>
        </FormField>
      </div>

      <FormField
        label="Indirizzo di consegna"
        required
        error={state.errors.commandAddress}
      >
        <MdsInput type={"text"} {...input("commandAddress")} />
      </FormField>

      <FormField
        label="Telefono per il locale"
        required
        error={state.errors.contactPhone}
        hint="Finisce nel messaggio per il locale ed è visibile ai colleghi della comanda."
      >
        <MdsInput type={"tel"} {...input("contactPhone")} />
      </FormField>

      <div className="flex flex-wrap gap-200">
        <MdsButton
          variant="secondary"
          tone="weak"
          disabled={pending}
          label="Crea la comanda"
        />
        <Link href={"/dashboard"}>
          <MdsButton variant="light" type={"button"} label="Annulla" />
        </Link>
      </div>
    </form>
  );
}
