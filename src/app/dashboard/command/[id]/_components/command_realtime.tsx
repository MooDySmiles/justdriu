"use client";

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
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 300);
    };

    // DELETE events can't be filtered by column, so they are listened to on the whole table
    const channel = client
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

    return () => {
      clearTimeout(timer);
      void client.removeChannel(channel);
    };
  }, [commandId, router]);

  return null;
}
