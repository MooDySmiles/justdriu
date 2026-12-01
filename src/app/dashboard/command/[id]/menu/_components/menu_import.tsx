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
} from "@maggioli-design-system/magma-react";
import { useMemo, useState, useTransition } from "react";
import { type Functions } from "types/database-functions";

type MenuDish = Functions<"menu">[number];

type Row = {
  key: number;
  include: boolean;
  /** dish of the menu to update, null for a new dish of the day */
  dishId: number | null;
  name: string;
  description: string;
  price: string;
  /** the line as read from the message */
  source: string;
};

const NEW_DISH = "new";

const priceInput = (price: number) => price.toFixed(2).replace(".", ",");

export default function MenuImport({
  commandId,
  menu,
  deliveryDate,
}: Readonly<{
  commandId: number;
  menu: MenuDish[];
  /** "DD/MM/YYYY", day of the new dishes of the day */
  deliveryDate: string;
}>) {
  const [message, setMessage] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string>();
  const [saving, startSaving] = useTransition();

  const dishes = useMemo(
    () => new Map(menu.map((dish) => [dish.dish_id, dish])),
    [menu],
  );
  const sortedMenu = useMemo(
    () => [...menu].sort((a, b) => a.name.localeCompare(b.name, "it")),
    [menu],
  );

  function read() {
    setError(undefined);
    setRows(
      parseMenuMessage(message).map((item, index) => {
        const match = matchDish(item.name, menu);
        // rows that change nothing start excluded
        const changes =
          item.price !== null &&
          (!match || Math.abs(match.price - item.price) >= 0.005);
        return {
          key: index,
          include: changes,
          dishId: match?.dish_id ?? null,
          name: item.name,
          description: item.description,
          price: item.price === null ? "" : priceInput(item.price),
          source: [item.name, item.description].filter(Boolean).join(" — "),
        };
      }),
    );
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
    (row.dishId !== null || !!row.name.trim());
  const updatesOf = (dishId: number) =>
    selected.filter((row) => row.dishId === dishId).length;

  function status(row: Row) {
    const price = parsePrice(row.price);
    if (price === null)
      return "Prezzo mancante: inseriscilo o escludi la riga.";
    if (row.dishId === null)
      return `Nuovo piatto del giorno del ${deliveryDate}`;
    const dish = dishes.get(row.dishId);
    const change =
      dish && Math.abs(dish.price - price) < 0.005
        ? "Prezzo invariato"
        : `Prezzo ${formatEuro(dish?.price ?? 0)} → ${formatEuro(price)}`;
    return row.include && updatesOf(row.dishId) > 1
      ? `${change} · Anche un'altra riga selezionata aggiorna questo piatto`
      : change;
  }

  function save() {
    setError(undefined);
    if (selected.some((row) => !isValid(row))) {
      setError("Controlla prezzo e nome delle righe selezionate.");
      return;
    }
    startSaving(async () => {
      const result = await importMenu({
        commandId,
        items: selected.map((row) => ({
          dishId: row.dishId,
          name: row.dishId === null ? row.name.trim() : "",
          description: row.dishId === null ? row.description.trim() : "",
          price: parsePrice(row.price)!,
        })),
      });
      // on success the action goes back to the command summary
      if (result?.error) setError(result.error);
    });
  }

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
      >
        Leggi il messaggio
      </MdsButton>

      {rows?.length === 0 && (
        <MdsText variant={"info"}>
          Non ho trovato piatti con un prezzo nel messaggio.
        </MdsText>
      )}

      {rows && rows.length > 0 && (
        <>
          <MdsText variant={"info"} typography={"detail"}>
            {selected.length} righe selezionate su {rows.length}. Le righe che
            non cambiano nulla partono escluse; se l&apos;abbinamento è
            sbagliato scegli il piatto giusto o &quot;Nuovo piatto del
            giorno&quot;.
          </MdsText>

          {rows.map((row) => (
            <div key={row.key} className="flex flex-col gap-y-200">
              <MdsInputSwitch
                type="checkbox"
                checked={row.include}
                onMdsInputSwitchChange={(event) =>
                  update(row.key, { include: event.detail.checked })
                }
              >
                {row.source}
              </MdsInputSwitch>
              <div className="flex flex-wrap gap-200">
                <MdsInputSelect
                  className="min-w-4000 flex-1"
                  // options carry strings: a number would not select any of them
                  value={row.dishId === null ? NEW_DISH : String(row.dishId)}
                  onMdsInputSelectChange={(event) => {
                    const value = inputText(event);
                    update(row.key, {
                      dishId: value === NEW_DISH ? null : Number(value),
                    });
                  }}
                >
                  <option value={NEW_DISH}>Nuovo piatto del giorno</option>
                  {sortedMenu.map((dish) => (
                    <option key={dish.dish_id} value={dish.dish_id}>
                      {dish.name} ({formatEuro(dish.price)})
                    </option>
                  ))}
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
                </div>
              )}
              <MdsText
                variant={"info"}
                typography={"detail"}
                className={
                  row.include && !isValid(row) ? "text-status-error" : ""
                }
              >
                {status(row)}
              </MdsText>
              <MdsHr />
            </div>
          ))}

          <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-200 rounded-lg bg-tone-neutral-09 p-400 shadow-md-up tablet:bottom-200">
            <MdsText className="font-semibold">
              {selected.length}{" "}
              {selected.length === 1 ? "modifica" : "modifiche"}
            </MdsText>
            <MdsButton
              variant="success"
              disabled={saving || selected.length === 0}
              onClick={save}
            >
              Aggiorna il menù
            </MdsButton>
          </div>
          {error && <MdsText className="text-status-error">{error}</MdsText>}
        </>
      )}
    </div>
  );
}
