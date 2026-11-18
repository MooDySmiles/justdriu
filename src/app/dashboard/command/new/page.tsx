"use client";

import { saveCommand } from "@/server/commands";
import { getFoodProviders } from "@/server/food_provider";
import { MdsButton, MdsHr, MdsInput, MdsInputSelect, MdsText } from "@maggioli-design-system/magma-react";
import { getUserProfile } from "@utils/supabase/api/user";
import { createClient } from "@utils/supabase/client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useFormState } from "react-dom";
import { type Tables } from "types/database";

export default function NewCommandPage() {
  const [user, setUser] = useState<Tables<"profile">>();
  const [foodProviders, setFoodProviders] =
    useState<Tables<"food_provider">[]>();
  const [state, formAction] = useFormState(saveCommand, { errors: {} });

  const today = new Date().toISOString().split("T")[0];

  const client = createClient();

  const retrieveUser = async () => {
    const { data: user } = await getUserProfile(client);

    if (!user) throw new Error("Unauthorized");

    setUser(user);
  };

  const retrieveFoodProviders = async () => {
    const foodProviders = await getFoodProviders();

    setFoodProviders(foodProviders);
  };

  useEffect(() => {
    void retrieveUser();
    void retrieveFoodProviders();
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
