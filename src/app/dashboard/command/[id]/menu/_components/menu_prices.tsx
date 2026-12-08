"use client";

import { importMenu } from "@/server/menu";
import { formatEuro } from "@/utils/command_message";
import { inputText } from "@/utils/mds_input";
import { parsePrice } from "@/utils/menu_message";
import {
  MdsBadge,
  MdsButton,
  MdsDetails,
  MdsIcon,
  MdsInput,
  MdsText,
} from "@maggioli-design-system/magma-react";
import { useMemo, useState, useTransition } from "react";
import { type Functions } from "types/database-functions";

type MenuDish = Functions<"menu">[number];

const priceInput = (price: number) => price.toFixed(2).replace(".", ",");

/**
 * Prices of the dishes typed by hand, without the daily message of the food provider:
 * the dishes of the menu change price for every command, the dishes of the day only
 * on this one. Closed until opened, the message stays the main way.
 */
export default function MenuPrices({
  commandId,
  menu,
}: Readonly<{
  commandId: number;
  /** menu of the food provider plus the dishes of the day of this command */
  menu: MenuDish[];
}>) {
  /** prices as typed, by dish: only the dishes the organizer touched */
  const [prices, setPrices] = useState<Record<number, string>>({});
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string>();
  const [saving, startSaving] = useTransition();

  // categories in menu order, the dishes of the day of the command first
  const groups = useMemo(() => {
    const byType = new Map<number, { name: string; dishes: MenuDish[] }>();
    for (const dish of [...menu].sort((a, b) => a.type_id - b.type_id)) {
      const group = byType.get(dish.type_id) ?? { name: dish.type, dishes: [] };
      group.dishes.push(dish);
      byType.set(dish.type_id, group);
    }
    const daily = (group: { dishes: MenuDish[] }) =>
      group.dishes.some((dish) => dish.daily);
    return [...byType.entries()]
      .map(([id, group]) => ({
        id,
        ...group,
        dishes: group.dishes.sort((a, b) => a.name.localeCompare(b.name, "it")),
      }))
      .sort((a, b) => Number(daily(b)) - Number(daily(a)));
  }, [menu]);

  const typed = (dish: MenuDish) => prices[dish.dish_id];
  /** the typed price when it differs from the price of now; null when it is not a price */
  const changeOf = (dish: MenuDish) => {
    const text = typed(dish);
    if (text === undefined) return undefined;
    const price = parsePrice(text);
    if (price === null || price <= 0) return null;
    return Math.abs(price - dish.price) < 0.005 ? undefined : price;
  };

  const changes = menu
    .map((dish) => ({ dish, price: changeOf(dish) }))
    .filter((change) => change.price !== undefined);
  const invalid = changes.some((change) => change.price === null);

  const search = query.trim().toLowerCase();
  const visible = groups
    .map((group) => ({
      ...group,
      dishes: group.dishes.filter(
        (dish) => !search || dish.name.toLowerCase().includes(search),
      ),
    }))
    .filter((group) => group.dishes.length > 0);

  function save() {
    setError(undefined);
    if (invalid) {
      setError("Controlla i prezzi in rosso: ad esempio 9,50.");
      return;
    }
    startSaving(async () => {
      const result = await importMenu({
        commandId,
        // no message: the one already shared on the command stays
        message: "",
        items: changes.map(({ dish, price }) => ({
          dishId: dish.dish_id,
          typeId: null,
          name: "",
          description: "",
          price: price!,
        })),
      });
      // on success the action goes back to the command summary
      if (result?.error) setError(result.error);
    });
  }

  return (
    <MdsDetails className="rounded-md border border-solid border-border-muted bg-surface-raised px-400 py-300">
      <MdsIcon
        slot="icon"
        name="mi/outline/edit"
        className="size-500 fill-current text-accent-fg"
      />
      <MdsText slot="title" typography="h6">
        Modifica i prezzi a mano, senza messaggio
      </MdsText>
      <div className="flex flex-col gap-y-300 pt-200">
        <MdsText variant="info" typography="detail">
          Scrivi il nuovo prezzo accanto al piatto e premi «Salva i prezzi». I
          piatti del menù cambiano prezzo anche per le prossime comande, i
          piatti del giorno solo in questa. Chi ha già scelto un piatto lo paga
          al nuovo prezzo.
        </MdsText>
        <MdsInput
          type="search"
          placeholder="Cerca un piatto"
          value={query}
          onMdsInputChange={(event) => setQuery(inputText(event))}
        />

        {visible.length === 0 && (
          <MdsText variant="info">Nessun piatto con questo nome.</MdsText>
        )}

        {visible.map((group) => (
          <section key={group.id} className="flex flex-col">
            <MdsText typography="h6" className="pb-100">
              {group.name}
            </MdsText>
            {group.dishes.map((dish) => {
              const change = changeOf(dish);
              return (
                <div
                  key={`${dish.daily}-${dish.dish_id}`}
                  className="flex flex-wrap items-center justify-between gap-x-300 gap-y-100 border-0 border-b border-solid border-border-muted py-200"
                >
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex flex-wrap items-center gap-x-200">
                      <MdsText>{dish.name}</MdsText>
                      {dish.daily && (
                        <MdsBadge variant="orange">Del giorno</MdsBadge>
                      )}
                    </div>
                    <MdsText
                      variant="info"
                      typography="detail"
                      className={change === null ? "text-danger-fg" : ""}
                    >
                      {change === null
                        ? "Prezzo non valido"
                        : change === undefined
                          ? `Adesso ${formatEuro(dish.price)}`
                          : `${formatEuro(dish.price)} → ${formatEuro(change)}`}
                    </MdsText>
                  </div>
                  <MdsInput
                    className="w-2400"
                    type="text"
                    placeholder="Prezzo"
                    aria-label={`Prezzo di ${dish.name}`}
                    value={typed(dish) ?? priceInput(dish.price)}
                    onMdsInputChange={(event) =>
                      setPrices((current) => ({
                        ...current,
                        [dish.dish_id]: inputText(event),
                      }))
                    }
                  />
                </div>
              );
            })}
          </section>
        ))}

        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-200 rounded-xs bg-surface-overlay p-400 shadow-md-up tablet:bottom-200">
          <MdsText className="font-semibold">
            {changes.length === 0
              ? "Nessun prezzo modificato"
              : `${changes.length} ${changes.length === 1 ? "prezzo modificato" : "prezzi modificati"}`}
          </MdsText>
          <MdsButton
            variant="success"
            disabled={saving || changes.length === 0}
            onClick={save}
            label="Salva i prezzi"
          />
        </div>
        {error && <MdsText className="text-danger-fg">{error}</MdsText>}
      </div>
    </MdsDetails>
  );
}
