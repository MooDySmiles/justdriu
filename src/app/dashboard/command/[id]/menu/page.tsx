import { appTime } from "@/utils/date";
import { MdsButton, MdsText } from "@maggioli-design-system/magma-react";
import { getCommandWithProvider } from "@utils/supabase/api/command";
import { getMenu } from "@utils/supabase/api/menu";
import { getUserProfile } from "@utils/supabase/api/user";
import { createClient } from "@utils/supabase/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import MenuImport from "./_components/menu_import";

/**
 * The organizer pastes the daily message of the food provider: prices update the menu,
 * new dishes become dishes of the day of the delivery date.
 */
export default async function MenuImportPage({
  params,
}: Readonly<{
  params: Promise<{ id: string }>;
}>) {
  const { id } = await params;
  const commandId = Number(id);
  if (!Number.isInteger(commandId)) notFound();

  const client = await createClient();

  const { data: user } = await getUserProfile(client);

  if (!user) throw new Error("Unauthorized");

  const { data: command, error } = await getCommandWithProvider(
    client,
    commandId,
  );

  if (error) throw new Error(error.message);
  if (!command?.food_provider_id) notFound();

  const back = (
    <Link
      href={`/dashboard/command/${commandId}`}
      className="text-inherit no-underline"
    >
      <MdsText variant={"info"} typography={"detail"}>
        ← Torna alla comanda
      </MdsText>
    </Link>
  );

  if (command.organizer !== user.id || command.status !== "open") {
    return (
      <div className="flex flex-col gap-y-200">
        {back}
        <MdsText>
          Solo chi ha aperto la comanda può aggiornare il menù, finché è aperta.
        </MdsText>
        <Link href={`/dashboard/command/${commandId}`}>
          <MdsButton variant="light">Torna alla comanda</MdsButton>
        </Link>
      </div>
    );
  }

  const delivery = appTime(command.delivery_datetime ?? undefined);
  const { data: menu, error: menuError } = await getMenu(
    client,
    command.food_provider_id,
    delivery.format("YYYY-MM-DD"),
  );

  if (menuError) throw new Error(menuError.message);

  return (
    <div className="flex flex-col gap-y-400">
      <div className="flex flex-col gap-y-100">
        {back}
        <MdsText variant={"title"} typography={"h3"}>
          Aggiorna il menù di {command.food_provider?.name ?? "questo locale"}
        </MdsText>
        <MdsText variant={"info"} typography={"label"}>
          Incolla il messaggio che il locale manda su WhatsApp. I prezzi
          aggiornano il menù, i piatti nuovi diventano piatti del giorno del{" "}
          {delivery.format("DD/MM/YYYY")}. Controlla le righe prima di salvare.
        </MdsText>
      </div>

      <MenuImport
        commandId={commandId}
        menu={menu}
        deliveryDate={delivery.format("DD/MM/YYYY")}
      />
    </div>
  );
}
