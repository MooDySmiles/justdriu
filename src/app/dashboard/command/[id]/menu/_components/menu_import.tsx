"use client";

import { importMenu } from "@/server/menu";
import { formatEuro } from "@/utils/command_message";
import { inputText } from "@/utils/mds_input";
import { matchDish, parseMenuMessage, parsePrice } from "@/utils/menu_message";
import {
  MdsButton,
  MdsHr,
  MdsInput,
  MdsInputSelect,
  MdsInputSwitch,
  MdsText,
  MdsTooltip,
} from "@maggioli-design-system/magma-react";
import { useMemo, useState, useTransition } from "react";
import { type Functions } from "types/database-functions";

type MenuDish = Functions<"menu">[number];
type DayDish = Functions<"day_dishes">[number];

/**
 * A dish a row can point to:
 * - menu: in the menu of the food provider, the row changes its price
 * - command: dish of the day already on this command
 * - seen: dish of the day of another command, the row adds it to this one
 */
type KnownDish = {
  dish_id: number;
  name: string;
  price: number;
  kind: "menu" | "command" | "seen";
  /** "DD/MM", the last day the food provider proposed it (seen) */
  lastOn?: string;
};

type Row = {
  key: number;
  /** saved with the others when the organizer confirms */
  include: boolean;
  /** dish the row points to, null for a new dish */
  dishId: number | null;
  /** where a new dish goes: on this command (dish of the day) or in the menu, for every command */
  newIn: "day" | "menu";
  /** category of a new dish of the menu */
  typeId: number | null;
  name: string;
  description: string;
  price: string;
  /** the line as read from the message */
  source: string;
};

const NEW_DAY_DISH = "new-day";
const NEW_MENU_DISH = "new-menu";

const priceInput = (price: number) => price.toFixed(2).replace(".", ",");

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, "it");

const nameKey = (name: string) => name.trim().toLowerCase();

/** "2026-12-02" -> "02/12" */
const dayMonth = (date: string) =>
  date.split("-").reverse().slice(0, 2).join("/");

export default function MenuImport({
  commandId,
  menu,
  dayDishes,
  savedMessage,
}: Readonly<{
  commandId: number;
  /** menu of the food provider plus the dishes of the day of this command */
  menu: MenuDish[];
  /** dishes of the day the food provider proposed in any command */
  dayDishes: DayDish[];
  /** the message already shared on the command: the page opens with it read */
  savedMessage: string;
}>) {
  const known = useMemo(() => {
    const onCommand: KnownDish[] = menu
      .filter((dish) => dish.daily)
      .map((dish) => ({ ...dish, kind: "command" as const }))
      .sort(byName);
    const fixed: KnownDish[] = menu
      .filter((dish) => !dish.daily)
      .map((dish) => ({ ...dish, kind: "menu" as const }))
      .sort(byName);
    const onCommandNames = new Set(onCommand.map((dish) => nameKey(dish.name)));
    const seen: KnownDish[] = dayDishes
      .filter((dish) => !onCommandNames.has(nameKey(dish.name)))
      .map((dish) => ({
        ...dish,
        kind: "seen" as const,
        lastOn: dayMonth(dish.last_on),
      }))
      .sort(byName);
    // categories of the menu, in menu order, for the new dishes of the menu
    const types = new Map<number, string>();
    for (const dish of [...menu].sort((a, b) => a.type_id - b.type_id))
      if (!dish.daily) types.set(dish.type_id, dish.type);
    return {
      types,
      onCommand,
      fixed,
      seen,
      // order of preference of the matching: what is already on the command, the menu,
      // the dishes of the day of other commands
      candidates: [...onCommand, ...fixed, ...seen],
      byId: new Map(
        [...onCommand, ...fixed, ...seen].map((dish) => [dish.dish_id, dish]),
      ),
    };
  }, [menu, dayDishes]);

  /** the dishes of a message, matched to the known ones: the rows that change something are checked */
  function rowsOf(text: string): Row[] {
    return parseMenuMessage(text).map((item, index) => {
      const match = matchDish(item.name, known.candidates);
      // rows that change nothing start excluded
      const changes =
        item.price !== null &&
        (!match ||
          match.kind === "seen" ||
          Math.abs(match.price - item.price) >= 0.005);
      return {
        key: index,
        include: changes,
        dishId: match?.dish_id ?? null,
        newIn: "day" as const,
        typeId: null,
        name: item.name,
        description: item.description,
        price: item.price === null ? "" : priceInput(item.price),
        source: [item.name, item.description].filter(Boolean).join(" — "),
      };
    });
  }

  const [message, setMessage] = useState(savedMessage);
  // with a message already shared the page opens on its rows, compared with the menu of now
  const [rows, setRows] = useState<Row[] | null>(() =>
    savedMessage ? rowsOf(savedMessage) : null,
  );
  /** the message the rows come from: saving shares it with the colleagues */
  const [readMessage, setReadMessage] = useState(savedMessage);
  const [error, setError] = useState<string>();
  const [saving, startSaving] = useTransition();

  function read() {
    setError(undefined);
    setReadMessage(message);
    setRows(rowsOf(message));
  }

  function update(key: number, change: Partial<Row>) {
    setRows(
      (current) =>
        current?.map((row) =>
          row.key === key ? { ...row, ...change } : row,
        ) ?? null,
    );
  }

  const selected = rows?.filter((row) => row.include) ?? [];
  const isValid = (row: Row) =>
    parsePrice(row.price) !== null &&
    (row.dishId !== null ||
      (!!row.name.trim() && (row.newIn === "day" || row.typeId !== null)));
  const usesOf = (dishId: number) =>
    selected.filter((row) => row.dishId === dishId).length;

  function status(row: Row) {
    const price = parsePrice(row.price);
    if (price === null)
      return "Prezzo mancante: inseriscilo o escludi la riga.";
    if (row.dishId === null && row.newIn === "menu")
      return row.typeId === null
        ? "Scegli la categoria del menù per il piatto nuovo."
        : `Nuovo piatto del menù del locale, in «${known.types.get(row.typeId)}»: si potrà ordinare in tutte le comande`;
    if (row.dishId === null)
      return "Nuovo piatto del giorno, solo per questa comanda";
    const dish = known.byId.get(row.dishId);
    if (!dish) return "";
    const samePrice = Math.abs(dish.price - price) < 0.005;
    const change = `${formatEuro(dish.price)} → ${formatEuro(price)}`;
    const text = {
      menu: samePrice
        ? "Prezzo invariato"
        : `Prezzo ${change}, anche per le prossime comande`,
      command: samePrice
        ? "Già tra i piatti del giorno della comanda"
        : `Già nella comanda, prezzo ${change}`,
      seen: `Piatto del giorno già proposto il ${dish.lastOn}: lo aggiungo alla comanda a ${formatEuro(price)}`,
    }[dish.kind];
    return row.include && usesOf(row.dishId) > 1
      ? `${text} · Anche un'altra riga selezionata usa questo piatto`
      : text;
  }

  /** what the checkbox of the row does */
  function tooltip(row: Row) {
    const kind =
      row.dishId === null
        ? row.newIn === "menu"
          ? "newMenu"
          : "new"
        : (known.byId.get(row.dishId)?.kind ?? "menu");
    const action = {
      new: "aggiunge il piatto alla comanda e lo salva per le prossime volte",
      newMenu: "aggiunge il piatto al menù del locale, per tutte le comande",
      seen: "aggiunge alla comanda il piatto già salvato",
      command: "aggiorna il prezzo del piatto in questa comanda",
      menu: "aggiorna il prezzo nel menù del locale, anche per le prossime comande",
    }[kind];
    return row.include
      ? `Spuntata: «Aggiorna il menù» ${action}. Togli la spunta per non salvarla.`
      : `Senza spunta: la riga non viene salvata per niente. Spuntala e «Aggiorna il menù» ${action}.`;
  }

  function save() {
    setError(undefined);
    if (selected.some((row) => !isValid(row))) {
      setError("Controlla prezzo, nome e categoria delle righe selezionate.");
      return;
    }
    startSaving(async () => {
      const result = await importMenu({
        commandId,
        message: readMessage,
        items: selected.map((row) => ({
          dishId: row.dishId,
          typeId:
            row.dishId === null && row.newIn === "menu" ? row.typeId : null,
          name: row.dishId === null ? row.name.trim() : "",
          description: row.dishId === null ? row.description.trim() : "",
          price: parsePrice(row.price)!,
        })),
      });
      // on success the action goes back to the command summary
      if (result?.error) setError(result.error);
    });
  }

  const option = (dish: KnownDish) => (
    <option key={dish.dish_id} value={dish.dish_id}>
      {dish.name} ({formatEuro(dish.price)}
      {dish.lastOn ? `, ${dish.lastOn}` : ""})
    </option>
  );

  return (
    <div className="flex flex-col gap-y-400">
      <MdsInput
        type="textarea"
        placeholder="BUONGIORNO DA AMARCORD…"
        value={message}
        onMdsInputChange={(event) => setMessage(inputText(event))}
      />
      <MdsButton
        className="self-start"
        icon="mi/outline/content-paste"
        disabled={!message.trim()}
        onClick={read}
        label="Estrai i piatti dal messaggio"
      />

      {rows?.length === 0 && (
        <MdsText variant={"info"}>
          Non ho trovato piatti con un prezzo nel messaggio.
        </MdsText>
      )}

      {rows && rows.length > 0 && (
        <>
          {/* what the checkboxes do, before the rows */}
          <div className="flex flex-col gap-y-100">
            <MdsText variant={"info"} typography={"detail"}>
              Spunta le righe da salvare e premi «Aggiorna il menù»:
            </MdsText>
            <ul className="my-0 flex list-disc flex-col gap-y-100 pl-600">
              <li>
                <MdsText variant={"info"} typography={"detail"}>
                  i piatti del giorno vengono aggiunti a questa comanda e
                  restano salvati: quando il locale li ripropone li ritrovi già
                  pronti, senza ricrearli;
                </MdsText>
              </li>
              <li>
                <MdsText variant={"info"} typography={"detail"}>
                  i piatti del menù prendono il nuovo prezzo, anche per le
                  prossime comande;
                </MdsText>
              </li>
              <li>
                <MdsText variant={"info"} typography={"detail"}>
                  con «Nuovo piatto del menù» il piatto entra nel menù del
                  locale e si può ordinare in tutte le comande, non solo in
                  questa.
                </MdsText>
              </li>
            </ul>
            <MdsText variant={"info"} typography={"detail"}>
              Le righe senza spunta non vengono salvate per niente: il piatto
              non entra nella comanda, non viene ricordato per le prossime volte
              e il suo prezzo non cambia. Quelle che non cambierebbero nulla
              partono già senza spunta. Se un abbinamento è sbagliato, scegli il
              piatto giusto dall&apos;elenco.
            </MdsText>
          </div>

          {rows.map((row) => (
            <div key={row.key} className="flex flex-col gap-y-200">
              <div>
                <MdsInputSwitch
                  id={`menu-row-${row.key}`}
                  type="checkbox"
                  checked={row.include}
                  onMdsInputSwitchChange={(event) =>
                    update(row.key, { include: event.detail.checked })
                  }
                >
                  {row.source}
                </MdsInputSwitch>
                <MdsTooltip
                  target={`#menu-row-${row.key}`}
                  placement="top-start"
                >
                  {tooltip(row)}
                </MdsTooltip>
              </div>
              <div className="flex flex-wrap gap-200">
                <MdsInputSelect
                  className="min-w-4000 flex-1"
                  // options carry strings: a number would not select any of them
                  value={
                    row.dishId !== null
                      ? String(row.dishId)
                      : row.newIn === "menu"
                        ? NEW_MENU_DISH
                        : NEW_DAY_DISH
                  }
                  onMdsInputSelectChange={(event) => {
                    const value = inputText(event);
                    update(
                      row.key,
                      value === NEW_DAY_DISH
                        ? { dishId: null, newIn: "day" }
                        : value === NEW_MENU_DISH
                          ? { dishId: null, newIn: "menu" }
                          : { dishId: Number(value) },
                    );
                  }}
                >
                  <option value={NEW_DAY_DISH}>
                    Nuovo piatto del giorno (solo questa comanda)
                  </option>
                  <option value={NEW_MENU_DISH}>
                    Nuovo piatto del menù (tutte le comande)
                  </option>
                  {known.onCommand.length > 0 && (
                    <optgroup label="Piatti del giorno della comanda">
                      {known.onCommand.map(option)}
                    </optgroup>
                  )}
                  {known.seen.length > 0 && (
                    <optgroup label="Piatti del giorno già proposti">
                      {known.seen.map(option)}
                    </optgroup>
                  )}
                  <optgroup label="Menù del locale">
                    {known.fixed.map(option)}
                  </optgroup>
                </MdsInputSelect>
                <MdsInput
                  className="w-2400"
                  type="text"
                  placeholder="Prezzo"
                  value={row.price}
                  onMdsInputChange={(event) =>
                    update(row.key, { price: inputText(event) })
                  }
                />
              </div>
              {row.dishId === null && (
                <div className="flex flex-wrap gap-200">
                  <MdsInput
                    className="min-w-4000 flex-1"
                    type="text"
                    placeholder="Nome del piatto"
                    maxlength={120}
                    value={row.name}
                    onMdsInputChange={(event) =>
                      update(row.key, { name: inputText(event) })
                    }
                  />
                  <MdsInput
                    className="min-w-4000 flex-1"
                    type="text"
                    placeholder="Descrizione"
                    maxlength={300}
                    value={row.description}
                    onMdsInputChange={(event) =>
                      update(row.key, { description: inputText(event) })
                    }
                  />
                  {row.newIn === "menu" && (
                    <MdsInputSelect
                      className="min-w-4000 flex-1"
                      // the placeholder option stays selected until a category is chosen:
                      // without it the first category looked chosen while none was
                      placeholder="Categoria del menù"
                      value={row.typeId === null ? "" : String(row.typeId)}
                      onMdsInputSelectChange={(event) => {
                        const value = inputText(event);
                        update(row.key, {
                          typeId: value ? Number(value) : null,
                        });
                      }}
                    >
                      {[...known.types].map(([id, type]) => (
                        <option key={id} value={id}>
                          {type}
                        </option>
                      ))}
                    </MdsInputSelect>
                  )}
                </div>
              )}
              <MdsText
                variant={"info"}
                typography={"detail"}
                className={row.include && !isValid(row) ? "text-danger-fg" : ""}
              >
                {status(row)}
              </MdsText>
              <MdsHr />
            </div>
          ))}

          <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-200 rounded-xs bg-surface-overlay p-400 shadow-md-up tablet:bottom-200">
            <MdsText className="font-semibold">
              {selected.length === 0
                ? "Nessun piatto: salvo solo il messaggio"
                : `${selected.length} ${selected.length === 1 ? "modifica" : "modifiche"}`}
            </MdsText>
            <MdsButton
              variant="success"
              disabled={saving}
              onClick={save}
              label="Aggiorna il menù"
            />
          </div>
          {error && <MdsText className="text-danger-fg">{error}</MdsText>}
        </>
      )}
    </div>
  );
}
