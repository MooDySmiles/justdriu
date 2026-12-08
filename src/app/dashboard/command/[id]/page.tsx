import Notice from "@/components/notice";
import { formatEuro, type MessageOrder } from "@/utils/command_message";
import { appTime, orderDeadline } from "@/utils/date";
import {
  MdsAvatar,
  MdsBadge,
  MdsButton,
  MdsText,
} from "@maggioli-design-system/magma-react";
import { getMenu } from "@utils/supabase/api/menu";
import { getUserProfile } from "@utils/supabase/api/user";
import { createClient } from "@utils/supabase/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import CommandMessage from "./_components/command_message";
import GuestOrderForm from "./_components/guest_order_form";
import { getPageCommand, getPageOrders } from "./_lib/data";

/** "Riepilogo" tab: who ordered what, the message for the food provider */
export default async function CommandPage({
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

  if (!command) {
    return (
      <div className="flex flex-col gap-y-200">
        <MdsText variant={"title"} typography={"h3"}>
          Comanda non trovata
        </MdsText>
        <MdsText variant={"info"}>Potrebbe essere stata eliminata.</MdsText>
        <Link href={"/dashboard"}>
          <MdsButton variant="light" label="Tutte le comande" />
        </Link>
      </div>
    );
  }

  const organizer =
    command.organizer && command.organizer !== user.id
      ? (await getUserProfile(client, command.organizer)).data
      : user;

  const [
    { data: orders, error: ordersError },
    { data: menu, error: menuError },
  ] = await Promise.all([
    getPageOrders(commandId),
    // with the dishes of the day of this command, at the price of that day
    getMenu(client, command.food_provider_id ?? 0, commandId),
  ]);

  if (ordersError) throw new Error(ordersError.message);
  if (menuError) throw new Error(menuError.message);

  const dishes = new Map(menu.map((dish) => [dish.dish_id, dish]));
  const isOpen = command.status === "open";
  const isOrganizer = command.organizer === user.id;
  const organizerName = organizer?.full_name ?? "Il coordinatore";
  const deadline = orderDeadline(command.delivery_datetime, command.end_hour);
  const deadlinePassed = !!deadline && deadline.isBefore(appTime());
  // choices can change until the command is sent and the deadline is not passed
  const acceptsOrders = isOpen && !deadlinePassed;

  const people = orders.map((order) => {
    const lines = order.order_dish.map((line) => {
      const dish = dishes.get(line.dish_id);
      return {
        dishId: line.dish_id,
        name: dish?.name ?? `Piatto ${line.dish_id}`,
        quantity: line.quantity ?? 1,
        note: line.note,
        price: dish?.price ?? 0,
      };
    });
    return {
      id: order.id,
      mine: order.profile_id === user.id,
      guestName: order.guest_name,
      name: order.guest_name ?? order.profile?.full_name ?? "Un collega",
      addedBy: order.profile?.full_name ?? "un collega",
      avatar: order.guest_name
        ? undefined
        : (order.profile?.avatar_url ?? undefined),
      confirmed: order.confirmed,
      lines,
      subtotal: lines.reduce(
        (sum, line) => sum + line.price * line.quantity,
        0,
      ),
    };
  });

  const withDishes = people.filter((person) => person.lines.length > 0);
  const confirmedCount = withDishes.filter((person) => person.confirmed).length;
  const total = withDishes.reduce((sum, person) => sum + person.subtotal, 0);

  const messageOrders: MessageOrder[] = withDishes.map((person) => ({
    person: person.name,
    lines: person.lines,
  }));

  const delivery = appTime(command.delivery_datetime ?? undefined);

  return (
    <div className="flex flex-col gap-y-600">
      {!isOpen ? (
        <Notice>
          La comanda è stata inviata: le scelte sono bloccate.
          {isOrganizer ? " Puoi riaprirla dal fondo della pagina." : ""}
        </Notice>
      ) : deadlinePassed ? (
        <Notice>
          Le scelte si sono chiuse alle {deadline?.format("HH:mm")}.
          {isOrganizer
            ? " Puoi mandare il messaggio al locale dal fondo della pagina."
            : ""}
        </Notice>
      ) : (
        isOrganizer && (
          <Notice
            action={
              <Link href={`/dashboard/command/${command.id}/menu`}>
                <MdsButton
                  variant="light"
                  size="sm"
                  icon="mi/outline/restaurant-menu"
                  label={
                    command.menu_message
                      ? "Rivedi menù e prezzi"
                      : "Aggiorna menù e prezzi"
                  }
                />
              </Link>
            }
          >
            {command.menu_message
              ? "Hai condiviso il messaggio del locale con il menù del giorno."
              : "Il locale ha mandato il menù del giorno, o è cambiato un prezzo?"}
          </Notice>
        )
      )}

      <section className="flex flex-col">
        <div className="flex flex-wrap items-baseline justify-between gap-x-200 pb-200">
          <MdsText variant={"title"} typography={"h4"}>
            Chi ha ordinato
          </MdsText>
          <MdsText variant={"info"} typography={"detail"}>
            {confirmedCount} di {withDishes.length}{" "}
            {withDishes.length === 1 ? "ha" : "hanno"} confermato
          </MdsText>
        </div>

        {people.length === 0 && (
          <MdsText variant={"info"} className="py-300">
            Ancora nessuno. Manda il link ai colleghi con «Condividi la
            comanda».
          </MdsText>
        )}

        {people.map((person) => (
          <div
            key={person.id}
            className="flex flex-col gap-y-100 border-0 border-b border-solid border-border-muted py-300"
          >
            <div className="flex flex-wrap items-center justify-between gap-200">
              <div className="flex items-center gap-x-200">
                <MdsAvatar
                  className="w-800"
                  src={person.avatar ?? ""}
                  initials={person.name.substring(0, 1)}
                />
                <MdsText className="font-semibold">
                  {person.mine && !person.guestName ? "Tu" : person.name}
                </MdsText>
                {person.guestName && (
                  <MdsText variant={"info"} typography={"detail"}>
                    aggiunto da {person.mine ? "te" : person.addedBy}
                  </MdsText>
                )}
              </div>
              {/* ml-auto: wrapped under the name on a phone, it stays on the right */}
              <div className="ml-auto flex items-center gap-x-300">
                {person.lines.length > 0 &&
                  (person.confirmed ? (
                    <MdsBadge variant="success">Ha scelto</MdsBadge>
                  ) : (
                    <MdsBadge variant="light">Sta scegliendo</MdsBadge>
                  ))}
                {acceptsOrders && person.mine && (
                  <Link
                    href={`/dashboard/command/${command.id}/order?order=${person.id}`}
                  >
                    <MdsButton
                      size="sm"
                      tone="weak"
                      icon="mi/outline/edit"
                      label="Modifica"
                    />
                  </Link>
                )}
              </div>
            </div>
            <ul className="my-0 flex list-none flex-col pl-1000">
              {person.lines.map((line) => (
                <li key={line.dishId}>
                  <MdsText>
                    {line.quantity > 1 ? `${line.quantity}× ` : ""}
                    {line.name}
                    {line.note ? ` (${line.note})` : ""}
                  </MdsText>
                </li>
              ))}
              <li>
                <MdsText variant={"info"} typography={"detail"}>
                  {person.lines.length
                    ? formatEuro(person.subtotal)
                    : "Nessun piatto"}
                </MdsText>
              </li>
            </ul>
          </div>
        ))}

        {withDishes.length > 0 && (
          <div className="flex justify-between pt-300">
            <MdsText variant={"title"} typography={"h5"}>
              Totale comanda
            </MdsText>
            <MdsText variant={"title"} typography={"h5"}>
              {formatEuro(total)}
            </MdsText>
          </div>
        )}

        {acceptsOrders && (
          <div className="pt-400">
            <GuestOrderForm commandId={command.id} />
          </div>
        )}
      </section>

      {/* only who created the command sends the message: the others don't receive it */}
      {isOrganizer ? (
        <CommandMessage
          commandId={command.id}
          status={command.status}
          unconfirmed={withDishes.length - confirmedCount}
          header={{
            deliveryTime: delivery.format("HH.mm"),
            deliveryAddress: command.delivery_address ?? "",
            contactName: organizer?.full_name ?? "",
            contactPhone: command.contact_phone ?? "",
            paymentMethod: command.payment_method,
          }}
          orders={messageOrders}
        />
      ) : (
        <MdsText variant={"info"} typography={"detail"}>
          Il messaggio per il locale lo invia {organizerName}, che ha creato la
          comanda.
        </MdsText>
      )}
    </div>
  );
}
