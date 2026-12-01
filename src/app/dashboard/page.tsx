import CommandList from "@/components/command/command_list";
import { getMyCommands } from "@/server/commands";
import { MdsIcon, MdsText } from "@maggioli-design-system/magma-react";
import { getCommandsSince } from "@utils/supabase/api/command";
import { createClient } from "@utils/supabase/server";
import { appTime } from "@/utils/date";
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

  const open = upcoming.filter((command) => command.status === "open");
  const sentToday = upcoming.filter(
    (command) =>
      command.status === "sent" &&
      appTime(command.delivery_datetime ?? undefined).isBefore(today.add(1, "day")),
  );

  return (
    <>
      <CommandList title="Comande aperte" commands={open}></CommandList>
      {open.length === 0 && (
        <MdsText variant={"info"}>
          Nessuna comanda aperta. Creane una e i colleghi la troveranno qui.
        </MdsText>
      )}
      {sentToday.length > 0 && (
        <CommandList title="Inviate oggi" commands={sentToday}></CommandList>
      )}
      {organizer?.length ? <CommandList title="Le mie comande" commands={organizer}></CommandList> : <></>}
      {participant?.length ? <CommandList title="Le comande a cui partecipo" commands={participant}></CommandList> : <></>}

      <Link href="/dashboard/command/new" aria-label="Nuova comanda">
        <MdsIcon
          name="mi/outline/loupe"
          className="absolute aspect-square w-1200 fill-justdriu-07 mobile:bottom-2000 mobile:right-400 tablet:bottom-1000 tablet:right-1000"
        />
      </Link>
    </>
  );
}
