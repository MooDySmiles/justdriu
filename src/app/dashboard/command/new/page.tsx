"use client";

import { saveCommand } from "@/server/commands";
import { getFoodProviders } from "@/server/food_provider";
import { PAYMENT_LABELS } from "@/utils/command_message";
import { appTime } from "@/utils/date";
import { MdsButton, MdsHr, MdsInput, MdsInputSelect, MdsText } from "@maggioli-design-system/magma-react";
import { getUserProfile } from "@utils/supabase/api/user";
import { createClient } from "@utils/supabase/client";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { type Tables } from "types/database";

export default function NewCommandPage() {
  const [user, setUser] = useState<Tables<"profile">>();
  const [foodProviders, setFoodProviders] =
    useState<Tables<"food_provider">[]>();
  const [state, formAction] = useActionState(saveCommand, { errors: {} });

  const today = appTime().format("YYYY-MM-DD");

  useEffect(() => {
    const client = createClient();

    void getUserProfile(client).then(({ data: user }) => {
      if (!user) throw new Error("Unauthorized");

      setUser(user);
    });
    void getFoodProviders().then(setFoodProviders);
  }, []);

  return (
    <form action={formAction} className="flex flex-col gap-y-400">
      <MdsText variant={"title"} typography={"h3"}>
        Nuovo ordine
      </MdsText>
      <div className="flex flex-col gap-200">
        <div className="flex flex-col">
          <MdsText className="font-semibold">Giorno</MdsText>
          <MdsInput
            type={"date"}
            name="commandDate"
            min={today}
            value={today}
          />
          {state.errors.commandDate && (
            <MdsText className="text-status-error">
              {state.errors.commandDate}
            </MdsText>
          )}
        </div>
        <div className="flex flex-col">
          <MdsText className="font-semibold">Esercente</MdsText>
          <MdsInputSelect name="commandFoodProvider">
            {foodProviders?.map((foodProvider) => (
              <option key={foodProvider.id} value={foodProvider.id}>
                {foodProvider.name}
              </option>
            ))}
          </MdsInputSelect>
          {state.errors.commandFoodProvider && (
            <MdsText className="text-status-error">
              {state.errors.commandFoodProvider}
            </MdsText>
          )}
        </div>
        <div className="flex flex-col">
          <MdsText className="font-semibold">Orario consegna</MdsText>
          <MdsInput
            type={"time"}
            name="commandTime"
            value={user?.preferred_ship_hour?.substring(0, 5) ?? "13:00"}
          />
          {state.errors.commandTime && (
            <MdsText className="text-status-error">
              {state.errors.commandTime}
            </MdsText>
          )}
        </div>
        <div className="flex flex-col">
          <MdsText className="font-semibold">Indirizzo consegna</MdsText>
          <MdsInput
            type={"text"}
            name="commandAddress"
            value={user?.preferred_ship_address ?? ""}
          />
          {state.errors.commandAddress && (
            <MdsText className="text-status-error">
              {state.errors.commandAddress}
            </MdsText>
          )}
        </div>
        <div className="flex flex-col">
          <MdsText className="font-semibold">Pagamento</MdsText>
          <MdsInputSelect name="paymentMethod">
            {Object.entries(PAYMENT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </MdsInputSelect>
          {state.errors.paymentMethod && (
            <MdsText className="text-status-error">
              {state.errors.paymentMethod}
            </MdsText>
          )}
        </div>
        <div className="flex flex-col">
          <MdsText className="font-semibold">Telefono per il locale</MdsText>
          <MdsInput type={"tel"} name="contactPhone" value={user?.phone ?? ""} />
          <MdsText variant={"info"} typography={"detail"}>
            Finisce nel messaggio per il locale ed è visibile ai colleghi della
            comanda.
          </MdsText>
          {state.errors.contactPhone && (
            <MdsText className="text-status-error">
              {state.errors.contactPhone}
            </MdsText>
          )}
        </div>
        <div className="flex flex-col">
          <MdsText className="font-semibold">Scadenza</MdsText>
          <MdsInput type={"time"} name="endHour" value="11:30" />
          {state.errors.endHour && (
            <MdsText className="text-status-error">
              {state.errors.endHour}
            </MdsText>
          )}
        </div>
      </div>
      <MdsHr />
      <div className="flex gap-x-400 self-end">
        <Link href={"/dashboard"}>
          <MdsButton className="bg-tone-grey-05" type={"button"}>
            Annulla
          </MdsButton>
        </Link>
        <MdsButton>Salva</MdsButton>
      </div>
    </form>
  );
}
