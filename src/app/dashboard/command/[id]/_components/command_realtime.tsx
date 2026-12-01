"use client";

import { type RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@utils/supabase/client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Reloads the server data of the page when a colleague changes their order
 * or the organizer changes the command, so the summary stays up to date.
 */
export default function CommandRealtime({
  commandId,
}: Readonly<{ commandId: number }>) {
  const router = useRouter();

  useEffect(() => {
    const client = createClient();
    let channel: RealtimeChannel | undefined;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 300);
    };

    void (async () => {
      // the channel must join with the user's token: joined as anonymous, row level
      // security hides the orders and the events arrive only if the token update
      // that follows is fast enough
      const { data } = await client.auth.getSession();
      await client.realtime.setAuth(data.session?.access_token ?? null);
      if (!active) return;

      // DELETE events can't be filtered by column, so they are listened to on the whole table
      channel = client
        .channel(`command-${commandId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "order",
            filter: `command_id=eq.${commandId}`,
          },
          refresh,
        )
        .on(
          "postgres_changes",
          { event: "DELETE", schema: "public", table: "order" },
          refresh,
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "command",
            filter: `id=eq.${commandId}`,
          },
          refresh,
        )
        .subscribe();
    })();

    return () => {
      active = false;
      clearTimeout(timer);
      if (channel) void client.removeChannel(channel);
    };
  }, [commandId, router]);

  return null;
}
