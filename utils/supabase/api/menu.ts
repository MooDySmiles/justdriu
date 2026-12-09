import { type Json } from "types/database";
import { type JustDriuClient } from "../client";

/**
 * The menu of the food provider.
 * @param command_id also the dishes of the day of that command (`daily`), at the price of that day
 */
export async function getMenu(
  client: JustDriuClient,
  food_provider_id: number,
  command_id?: number,
) {
  return client.rpc("menu", { food_provider_id, command_id });
}

/**
 * The menu of the food provider of a command, with the dishes of the day of that
 * command: the same rows as `getMenu`, without knowing the food provider first.
 */
export async function getCommandMenu(
  client: JustDriuClient,
  command_id: number,
) {
  return client.rpc("command_menu", { command_id });
}

/**
 * The dishes of the day the food provider already proposed in a command, one per name,
 * with the price and the day of the last time: the menu import adds them to a command again.
 */
export async function getDayDishes(
  client: JustDriuClient,
  food_provider_id: number,
) {
  return client.rpc("day_dishes", { food_provider_id });
}

export type MenuImportItem = {
  /**
   * dish of the menu whose price changes, or dish of the day already proposed that goes on
   * the command; null for a new dish
   */
  dishId: number | null;
  /** category of a new dish of the menu, for every command; null for a new dish of the day */
  typeId: number | null;
  name: string;
  description: string;
  price: number;
};

/**
 * Applies the daily message of the food provider to a command (see `import_menu` in the
 * migrations): new prices for the dishes of the menu, dishes of the day on the command.
 * Only the organizer of the command can do it, while the command is open.
 * @param message the message the items were read from, the colleagues read it while they choose
 */
export function importMenu(
  client: JustDriuClient,
  commandId: number,
  items: MenuImportItem[],
  message?: string,
) {
  const p_items = items.map((item) => ({
    dish_id: item.dishId,
    type_id: item.typeId,
    name: item.name,
    description: item.description,
    price: item.price,
  })) satisfies Json;

  return client.rpc("import_menu", {
    p_command_id: commandId,
    p_items,
    p_message: message,
  });
}
