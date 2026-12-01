import { MdsCard, MdsCardContent, MdsIcon, MdsText } from "@maggioli-design-system/magma-react";
import { appTime } from "@/utils/date";
import { getFoodProvider } from "@utils/supabase/api/food_provider";
import { getUserProfile } from "@utils/supabase/api/user";
import CommandStatusBadge from "./command_status_badge";
import { createClient } from "@utils/supabase/server";
import dayjs from "dayjs";
import { type Tables } from "types/database";

export default async function CommandCard({
  command,
}: Readonly<{
  command: Tables<"command">;
}>) {
  const client = await createClient();

  const { data: user } = await getUserProfile(client);

  let organizer = user;

  if (command.organizer && user?.id !== command.organizer) {
    const { data: _organizer } = await getUserProfile(
      client,
      command.organizer,
    );

    if (_organizer) organizer = _organizer;
  }

  const { data: foodProvider } = command.food_provider_id
    ? await getFoodProvider(client, command.food_provider_id)
    : { data: null };

  return (
    <MdsCard className="w-5600 bg-tone-neutral-10 mobile:w-4000" autoGrid>
      <MdsCardContent className="flex flex-col items-start justify-between gap-y-300 p-600">
        <MdsText className="self-center" typography={"h3"} variant={"title"}>
          {appTime(command.delivery_datetime ?? undefined).format("DD/MM/YYYY HH:mm")}
          {/* {new Date(command.delivery_datetime!).toLocaleString("it")} */}
        </MdsText>
        <div className="flex w-full items-center justify-between gap-x-250">
          <MdsText typography={"h5"}>{foodProvider?.name ?? "Locale"}</MdsText>
          <CommandStatusBadge status={command.status} />
        </div>
        <div className="flex items-center justify-between gap-x-250">
          <MdsIcon name="mi/outline/pin-drop" />
          <MdsText variant={"info"} typography={"detail"}>
            {command.delivery_address}
          </MdsText>
        </div>
        <div className="flex items-center justify-between gap-x-250">
          <MdsIcon name="mi/outline/sports-score" />
          <MdsText variant={"info"} typography={"detail"}>
            {dayjs()
              .set("h", parseInt(command.end_hour!.split(":")[0]!))
              .set("m", parseInt(command.end_hour!.split(":")[1]!))
              .format("HH:mm")}
          </MdsText>
        </div>
        <div className="flex items-center justify-between gap-x-250">
          <MdsIcon name="mi/outline/assignment-ind" />
          <MdsText variant={"info"} typography={"label"}>
            {organizer?.full_name}
          </MdsText>
        </div>
      </MdsCardContent>
    </MdsCard>
  );
}
