import CommandStatusBadge from "@/components/command/command_status_badge";
import {
  formatEuro,
  PAYMENT_LABELS,
  type MessageOrder,
} from "@/utils/command_message";
import { appTime, orderDeadline } from "@/utils/date";
import {
  MdsAvatar,
  MdsBadge,
  MdsButton,
  MdsHr,
  MdsText,
} from "@maggioli-design-system/magma-react";
import { getCommandWithProvider } from "@utils/supabase/api/command";
import { getMenu } from "@utils/supabase/api/menu";
import { getCommandOrders } from "@utils/supabase/api/order";
import { getUserProfile } from "@utils/supabase/api/user";
import { createClient } from "@utils/supabase/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import CommandMessage from "./_components/command_message";
import CommandRealtime from "./_components/command_realtime";
import GuestOrderForm from "./_components/guest_order_form";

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

  const { data: command, error } = await getCommandWithProvider(
    client,
    commandId,
  );

  if (error) throw new Error(error.message);

  if (!command) {
    return (
      <div className="flex flex-col gap-y-200">
        <MdsText variant={"title"} typography={"h3"}>
          Comanda non trovata
        </MdsText>
        <MdsText variant={"info"}>Potrebbe essere stata eliminata.</MdsText>
        <Link href={"/dashboard"}>
          <MdsButton variant="light">Tutte le comande</MdsButton>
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
    getCommandOrders(client, commandId),
    getMenu(client, command.food_provider_id ?? 0),
  ]);

  if (ordersError) throw new Error(ordersError.message);
  if (menuError) throw new Error(menuError.message);

  const dishes = new Map(menu.map((dish) => [dish.dish_id, dish]));
  const isOpen = command.status === "open";
  const deadline = orderDeadline(command.delivery_datetime, command.end_hour);
  const deadlinePassed = !!deadline && deadline.isBefore(appTime());
  // choices can change until the command is sent and the deadline is not passed
  const acceptsOrders = isOpen && !deadlinePassed;
  const isOrganizer = command.organizer === user.id;
  const organizerName = organizer?.full_name ?? "Il coordinatore";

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
  const myOrder = people.find((person) => person.mine && !person.guestName);

  const messageOrders: MessageOrder[] = withDishes.map((person) => ({
    person: person.name,
    lines: person.lines,
  }));

  const delivery = appTime(command.delivery_datetime ?? undefined);

  return (
    <div className="flex h-full flex-col gap-y-600">
      <CommandRealtime commandId={command.id} />

      <div className="flex flex-col gap-y-100">
        <Link href={"/dashboard"} className="text-inherit no-underline">
          <MdsText variant={"info"} typography={"detail"}>
            ← Tutte le comande
          </MdsText>
        </Link>
        <div className="flex items-center justify-between gap-x-200">
          <MdsText variant={"title"} typography={"h3"}>
            {command.food_provider?.name ?? "Locale"}
          </MdsText>
          <CommandStatusBadge status={command.status} />
        </div>
        <MdsText variant={"info"} typography={"label"}>
          Consegna il {delivery.format("DD/MM/YYYY")} alle{" "}
          {delivery.format("HH:mm")}, {command.delivery_address}
        </MdsText>
        <MdsText variant={"info"} typography={"label"}>
          Coordinatore: {organizerName} · Scelte entro le{" "}
          {command.end_hour?.substring(0, 5)} · Pagamento{" "}
          {PAYMENT_LABELS[command.payment_method]}
        </MdsText>
      </div>

      {acceptsOrders ? (
        <Link
          href={`/dashboard/command/${command.id}/order`}
          className="self-start"
        >
          <MdsButton icon="mi/baseline/add">
            {myOrder ? "Modifica il tuo ordine" : "Scegli i piatti"}
          </MdsButton>
        </Link>
      ) : isOpen ? (
        <MdsText>
          Le scelte si sono chiuse alle {deadline?.format("HH:mm")}.
          {isOrganizer
            ? " Puoi mandare il messaggio al locale dal fondo della pagina."
            : ""}
        </MdsText>
      ) : (
        <MdsText>
          La comanda è stata inviata: le scelte sono bloccate.
          {isOrganizer ? " Puoi riaprirla dal fondo della pagina." : ""}
        </MdsText>
      )}

      {isOpen && isOrganizer && (
        <Link
          href={`/dashboard/command/${command.id}/menu`}
          className="self-start"
        >
          <MdsButton variant="light" icon="mi/outline/restaurant-menu">
            Aggiorna il menù dal messaggio del locale
          </MdsButton>
        </Link>
      )}

      <section className="flex flex-col gap-y-300">
        <div className="flex flex-wrap items-baseline justify-between gap-x-200">
          <MdsText variant={"title"} typography={"h4"}>
            Chi ha ordinato
          </MdsText>
          <MdsText variant={"info"} typography={"detail"}>
            {confirmedCount} di {withDishes.length}{" "}
            {withDishes.length === 1 ? "ha" : "hanno"} confermato
          </MdsText>
        </div>

        {people.length === 0 && (
          <MdsText variant={"info"}>
            Ancora nessuno. Avvisa i colleghi di aprire la comanda da questa
            pagina.
          </MdsText>
        )}

        {people.map((person) => (
          <div key={person.id} className="flex flex-col gap-y-200">
            <div className="flex flex-wrap items-center justify-between gap-200">
              <div className="flex items-center gap-x-200">
                <MdsAvatar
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
              <div className="flex items-center gap-x-200">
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
                    <MdsButton variant="light" size="sm" icon="mi/outline/edit">
                      Modifica
                    </MdsButton>
                  </Link>
                )}
              </div>
            </div>
            <ul className="my-0 flex flex-col gap-y-100 pl-1200">
              {person.lines.map((line) => (
                <li key={line.dishId}>
                  <MdsText>
                    {line.quantity > 1 ? `${line.quantity}× ` : ""}
                    {line.name}
                    {line.note ? ` (${line.note})` : ""}
                  </MdsText>
                </li>
              ))}
              <li className="list-none">
                <MdsText variant={"info"} typography={"detail"}>
                  {person.lines.length
                    ? formatEuro(person.subtotal)
                    : "Nessun piatto"}
                </MdsText>
              </li>
            </ul>
            <MdsHr />
          </div>
        ))}

        {withDishes.length > 0 && (
          <div className="flex justify-between">
            <MdsText variant={"title"} typography={"h5"}>
              Totale comanda
            </MdsText>
            <MdsText variant={"title"} typography={"h5"}>
              {formatEuro(total)}
            </MdsText>
          </div>
        )}

        {acceptsOrders && <GuestOrderForm commandId={command.id} />}
      </section>

      <CommandMessage
        commandId={command.id}
        status={command.status}
        isOrganizer={isOrganizer}
        organizerName={organizerName}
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
    </div>
  );
}
