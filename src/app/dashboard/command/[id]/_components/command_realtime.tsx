"use client";

import { type RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@utils/supabase/client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Reloads the server data of the page when a colleague changes their order
 * or the organizer changes the command, and when the deadline to choose passes,
 * so the page stays up to date.
 */
export default function CommandRealtime({
  commandId,
  deadline,
}: Readonly<{
  commandId: number;
  /** last moment to choose (ISO), when the command has one */
  deadline?: string;
}>) {
  const router = useRouter();

  // a page left open across the deadline reloads by itself: it shows the closed
  // state and stops offering to change or delete the orders
  useEffect(() => {
    if (!deadline) return;
    const wait = new Date(deadline).getTime() - Date.now();
    // setTimeout can't wait more than 2^31 ms: such a page is reloaded before anyway
    if (wait <= 0 || wait > 2 ** 31 - 2000) return;
    // a moment later, so the server too sees the deadline as passed
    const timer = setTimeout(() => router.refresh(), wait + 1000);
    return () => clearTimeout(timer);
  }, [deadline, router]);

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
