import CommandList from "@/components/command/command_list";
import { getMyCommands } from "@/server/commands";
import { commandState } from "@/utils/command_state";
import { appTime } from "@/utils/date";
import { MdsButton, MdsText } from "@maggioli-design-system/magma-react";
import { getCommandsSince } from "@utils/supabase/api/command";
import { createClient } from "@utils/supabase/server";
import Link from "next/link";

export default async function DashboardPage() {
  const client = await createClient();
  const { organizer, participant, error } = await getMyCommands();

  const today = appTime().startOf("day");
  const { data: upcoming, error: upcomingError } = await getCommandsSince(
    client,
    today.toISOString(),
  );
  if (error) {
    return <div>{error.message}</div>;
  }
  if (upcomingError) {
    return <div>{upcomingError.message}</div>;
  }

  const open = upcoming.filter((command) => commandState(command) === "open");
  // the deadline to choose is passed, the organizer has still to send them
  const closed = upcoming.filter(
    (command) => commandState(command) === "closed",
  );
  const sentToday = upcoming.filter(
    (command) =>
      command.status === "sent" &&
      appTime(command.delivery_datetime ?? undefined).isBefore(
        today.add(1, "day"),
      ),
  );
  // the user's commands (organized or joined) before today, latest first
  const past = [
    ...new Map(
      [...(organizer ?? []), ...(participant ?? [])]
        .filter(
          (command) =>
            command.delivery_datetime &&
            appTime(command.delivery_datetime).isBefore(today),
        )
        .map((command) => [command.id, command]),
    ).values(),
  ]
    .sort((a, b) =>
      (b.delivery_datetime ?? "").localeCompare(a.delivery_datetime ?? ""),
    )
    .slice(0, 10);

  return (
    <div className="flex flex-col gap-y-600">
      <header className="flex flex-col gap-y-100">
        <MdsText variant={"title"} typography={"h2"}>
          Comande
        </MdsText>
        <MdsText variant={"info"}>
          Ognuno sceglie il suo pranzo, uno solo manda l&apos;ordine.
        </MdsText>
      </header>

      <Link href="/dashboard/command/new">
        <MdsButton
          className="w-full"
          size="lg"
          variant="secondary"
          tone="weak"
          icon="mi/baseline/add"
          label="Nuova comanda"
        />
      </Link>

      <CommandList
        title="Comande aperte"
        commands={open}
        empty="Nessuna comanda aperta. Creane una e i colleghi la troveranno qui."
      />
      {closed.length > 0 && (
        <CommandList title="Chiuse, da inviare" commands={closed} />
      )}
      {sentToday.length > 0 && (
        <CommandList title="Inviate oggi" commands={sentToday} />
      )}
      {past.length > 0 && (
        <CommandList title="Le tue comande passate" commands={past} />
      )}
    </div>
  );
}
