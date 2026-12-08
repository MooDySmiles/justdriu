import Notice from "@/components/notice";
import { appTime } from "@/utils/date";
import { MdsText } from "@maggioli-design-system/magma-react";
import { getDayDishes, getMenu } from "@utils/supabase/api/menu";
import { getUserProfile } from "@utils/supabase/api/user";
import { createClient } from "@utils/supabase/server";
import { notFound } from "next/navigation";
import { getPageCommand } from "../_lib/data";
import MenuImport from "./_components/menu_import";
import MenuPrices from "./_components/menu_prices";

/**
 * The organizer pastes the daily message of the food provider: prices update the menu,
 * the dishes of the day go on this command. Dishes of the day the food provider already
 * proposed in another command are recognized and added again, not created again.
 * With a message already shared the page opens on it, its dishes already read.
 * Without a message the prices can be typed by hand, dish by dish.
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

  const { data: command, error } = await getPageCommand(commandId);

  if (error) throw new Error(error.message);
  if (!command?.food_provider_id) notFound();

  if (command.organizer !== user.id || command.status !== "open") {
    return (
      <Notice>
        Solo chi ha creato la comanda può aggiornare il menù, finché è aperta.
      </Notice>
    );
  }

  const [
    { data: menu, error: menuError },
    { data: dayDishes, error: dayDishesError },
  ] = await Promise.all([
    getMenu(client, command.food_provider_id, commandId),
    getDayDishes(client, command.food_provider_id),
  ]);

  if (menuError) throw new Error(menuError.message);
  if (dayDishesError) throw new Error(dayDishesError.message);

  const sharedAt = command.menu_message_at
    ? appTime(command.menu_message_at)
    : null;

  return (
    <div className="flex flex-col gap-y-400">
      <div className="flex flex-col gap-y-100">
        <MdsText variant={"title"} typography={"h4"}>
          Aggiorna il menù dal messaggio del locale
        </MdsText>
        <MdsText variant={"info"} typography={"detail"}>
          {command.menu_message
            ? `Qui sotto c'è il messaggio che hai condiviso${sharedAt ? ` il ${sharedAt.format("DD/MM")} alle ${sharedAt.format("HH.mm")}` : ""}, con i suoi piatti confrontati con il menù di adesso. Se il locale ne manda uno nuovo, incollalo al posto di questo e premi «Estrai i piatti dal messaggio».`
            : "Incolla il messaggio che il locale manda su WhatsApp: trovo piatti e prezzi e ti mostro cosa cambia, da controllare prima di salvare. Quando salvi, i colleghi della comanda possono leggere il messaggio mentre scelgono."}
        </MdsText>
      </div>

      {/* key: after a save the inputs start again from the saved prices */}
      <MenuPrices
        key={menu.map((dish) => `${dish.dish_id}:${dish.price}`).join()}
        commandId={commandId}
        menu={menu}
      />

      <MenuImport
        commandId={commandId}
        menu={menu}
        dayDishes={dayDishes}
        savedMessage={command.menu_message ?? ""}
      />
    </div>
  );
}
