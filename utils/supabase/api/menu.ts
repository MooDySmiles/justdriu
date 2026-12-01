import { type Json } from "types/database";
import { type JustDriuClient } from "../client";

/**
 * @param on_date "YYYY-MM-DD": fixed dishes plus the dishes of the day of that date;
 * without it every dish, dishes of the day of any date included
 */
export async function getMenu(
  client: JustDriuClient,
  food_provider_id: number,
  on_date?: string,
) {
  return client.rpc("menu", { food_provider_id, on_date });
}

export type MenuImportItem = {
  /** dish of the menu whose price changes, null for a new dish of the day */
  dishId: number | null;
  name: string;
  description: string;
  price: number;
};

/**
 * Updates the menu of the food provider of a command (see `import_menu` in the migrations):
 * new prices for the dishes of the menu, new dishes of the day for the delivery date.
 * Only the organizer of the command can do it, while the command is open.
 */
export function importMenu(
  client: JustDriuClient,
  commandId: number,
  items: MenuImportItem[],
) {
  const p_items = items.map((item) => ({
    dish_id: item.dishId,
    name: item.name,
    description: item.description,
    price: item.price,
  })) satisfies Json;

  return client.rpc("import_menu", { p_command_id: commandId, p_items });
}
