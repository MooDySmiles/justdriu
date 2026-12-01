import { getCommandWithProvider } from "@utils/supabase/api/command";
import { getCommandOrders } from "@utils/supabase/api/order";
import { createClient } from "@utils/supabase/server";
import { cache } from "react";

/** Command of the page, read once per request by the layout and the pages */
export const getPageCommand = cache(async (commandId: number) => {
  const client = await createClient();
  return getCommandWithProvider(client, commandId);
});

/** Orders of the command of the page, read once per request */
export const getPageOrders = cache(async (commandId: number) => {
  const client = await createClient();
  return getCommandOrders(client, commandId);
});
