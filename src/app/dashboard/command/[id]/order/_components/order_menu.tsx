"use client";

import Notice from "@/components/notice";
import { saveOrder } from "@/server/orders";
import { formatEuro } from "@/utils/command_message";
import { clearFlash, setFlash } from "@/utils/flash";
import { inputText } from "@/utils/mds_input";
import { orderMessage } from "@/utils/order_message";
import {
  MdsBadge,
  MdsButton,
  MdsInput,
  MdsModal,
  MdsText,
} from "@maggioli-design-system/magma-react";
import { type OrderLine } from "@utils/supabase/api/order";
import { useMemo, useState, useTransition } from "react";
import { type Functions } from "types/database-functions";
import { useDeleteOrder } from "../../_components/delete_order_button";

type MenuDish = Functions<"menu">[number];

type Category = {
  id: number;
  name: string;
  dishes: MenuDish[];
};

/** lower case and without accents, so "pokè" matches "poke" */
const normalize = (text: string) =>
  text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function Stepper({
  quantity,
  label,
  onChange,
}: Readonly<{
  quantity: number;
  label: string;
  onChange: (delta: number) => void;
}>) {
  if (quantity === 0) {
    return (
      <MdsButton
        className="shrink-0"
        variant="secondary"
        tone="weak"
        icon="mi/baseline/add"
        aria-label={`Aggiungi ${label}`}
        onClick={() => onChange(1)}
      />
    );
  }
  return (
    <div className="flex shrink-0 items-center gap-x-100 rounded-full bg-accent-surface-subtle p-50">
      <MdsButton
        tone="text"
        icon="mi/baseline/remove"
        aria-label={`Togli ${label}`}
        onClick={() => onChange(-1)}
      />
      <MdsText className="w-400 text-center font-semibold" aria-live="polite">
        {quantity}
      </MdsText>
      <MdsButton
        tone="text"
        icon="mi/baseline/add"
        aria-label={`Aggiungi un altro ${label}`}
        onClick={() => onChange(1)}
      />
    </div>
  );
}

/**
 * Filters of the menu by category. On a phone they scroll sideways, faded at the
 * edges where they continue; from the tablet up they wrap, all in sight.
 */
function CategoryChips({
  categories,
  selected,
  chosen,
  onSelect,
}: Readonly<{
  categories: Category[];
  /** undefined while searching, which looks in every category */
  selected: number | null | undefined;
  /** dishes chosen by category */
  chosen: Map<number, number>;
  onSelect: (category: number | null) => void;
}>) {
  const chips = [{ id: null, name: "Tutto" }, ...categories];

  return (
    <div
      role="group"
      aria-label="Categorie del menù"
      className="-mx-400 flex scroll-px-400 [scrollbar-width:none] gap-200 overflow-x-auto [mask-image:linear-gradient(to_right,transparent,black_1rem,black_calc(100%_-_1rem),transparent)] px-400 py-50 tablet:mx-0 tablet:flex-wrap tablet:[mask-image:none] tablet:px-0 [&::-webkit-scrollbar]:hidden"
    >
      {chips.map((chip) => {
        const active = chip.id === selected;
        const count = chip.id === null ? 0 : (chosen.get(chip.id) ?? 0);
        return (
          <button
            key={chip.id ?? "all"}
            type="button"
            aria-pressed={active}
            onClick={(event) => {
              onSelect(chip.id);
              event.currentTarget.scrollIntoView({
                behavior: "smooth",
                block: "nearest",
                inline: "nearest",
              });
            }}
            // relative: keeps the sr-only text inside the scrolling row, otherwise it widens the page
            className={`relative flex shrink-0 cursor-pointer items-center gap-x-100 rounded-full border border-solid px-300 py-100 font-info text-size-info-detail font-semibold whitespace-nowrap transition-colors ${
              active
                ? "border-accent-emphasis bg-accent-emphasis text-accent-on-emphasis"
                : "border-border-muted bg-wash-soft text-fg-default hover:border-accent-border hover:bg-accent-surface-subtle"
            }`}
          >
            {chip.name}
            {count > 0 && (
              <span className="min-w-[1.25rem] rounded-full bg-variant-secondary-09 px-100 text-center text-size-info-label leading-[1.25rem] text-variant-secondary-01">
                {count}
                <span className="sr-only"> scelti</span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default function OrderMenu({
  commandId,
  orderId,
  guestName,
  lockedReason,
  menu,
  initialLines,
  initialConfirmed,
}: Readonly<{
  commandId: number;
  orderId: number | null;
  guestName: string | null;
  /** why the menu is read only (command sent, deadline passed), null when choices are open */
  lockedReason: string | null;
  menu: MenuDish[];
  initialLines: OrderLine[];
  initialConfirmed: boolean;
}>) {
  const locked = lockedReason !== null;
  const [lines, setLines] = useState(initialLines);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<number | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState<string>();
  const [saving, startSaving] = useTransition();
  const removal = useDeleteOrder({
    commandId,
    orderId,
    guestName,
    from: "menu",
  });

  const dishes = useMemo(
    () => new Map(menu.map((dish) => [dish.dish_id, dish])),
    [menu],
  );
  const categories = useMemo(() => {
    const byType = new Map<number, Category>();
    for (const dish of [...menu].sort((a, b) => a.dish_id - b.dish_id)) {
      const group = byType.get(dish.type_id) ?? {
        id: dish.type_id,
        name: dish.type,
        dishes: [],
      };
      group.dishes.push(dish);
      byType.set(dish.type_id, group);
    }
    // categories with dishes of the day first, then in menu order
    const hasSpecials = (group: Category) =>
      group.dishes.some((dish) => dish.daily);
    return Array.from(byType.values()).sort(
      (a, b) => Number(hasSpecials(b)) - Number(hasSpecials(a)) || a.id - b.id,
    );
  }, [menu]);

  // searching looks in every category
  const query = normalize(search.trim());
  const visible = categories
    .filter((group) => query || category === null || group.id === category)
    .map((group) => ({
      ...group,
      dishes: group.dishes.filter(
        (dish) =>
          !query ||
          normalize(`${dish.name} ${dish.description ?? ""}`).includes(query),
      ),
    }))
    .filter((group) => group.dishes.length > 0);

  const quantityOf = (dishId: number) =>
    lines.find((line) => line.dishId === dishId)?.quantity ?? 0;

  function changeQuantity(dishId: number, delta: number) {
    setLines((current) => {
      const line = current.find((l) => l.dishId === dishId);
      if (!line)
        return delta > 0
          ? [...current, { dishId, quantity: delta, note: "" }]
          : current;
      const quantity = line.quantity + delta;
      return quantity > 0
        ? current.map((l) => (l.dishId === dishId ? { ...l, quantity } : l))
        : current.filter((l) => l.dishId !== dishId);
    });
  }

  function changeNote(dishId: number, note: string) {
    setLines((current) =>
      current.map((l) => (l.dishId === dishId ? { ...l, note } : l)),
    );
  }

  function save(confirmed: boolean) {
    setError(undefined);
    // read by the summary page: the action redirects there
    const message = confirmed ? orderMessage(lines, dishes) : undefined;
    if (message) setFlash(message);
    else clearFlash();
    startSaving(async () => {
      const result = await saveOrder({
        commandId,
        orderId: orderId ?? undefined,
        guestName: orderId ? undefined : (guestName ?? undefined),
        confirmed,
        lines,
      });
      if (result?.error) {
        clearFlash();
        setError(result.error);
        return;
      }
      // confirmed: the action goes back to the command summary. Saved without
      // confirming: the menu stays, on the saved order, with the review closed
      setReviewing(false);
    });
  }

  const chosen = new Map<number, number>();
  for (const line of lines) {
    const type = dishes.get(line.dishId)?.type_id;
    if (type !== undefined)
      chosen.set(type, (chosen.get(type) ?? 0) + line.quantity);
  }

  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = lines.reduce(
    (sum, line) => sum + (dishes.get(line.dishId)?.price ?? 0) * line.quantity,
    0,
  );
  const hadDishes = initialLines.length > 0;
  // the choices differ from the saved ones, whatever their order
  const changed =
    lines.length !== initialLines.length ||
    lines.some((line) => {
      const saved = initialLines.find((l) => l.dishId === line.dishId);
      return saved?.quantity !== line.quantity || saved.note !== line.note;
    });
  // a confirmed order left as it is: the review only shows it, nothing to save
  const viewing = initialConfirmed && !changed;
  const title = guestName ? `Ordine di ${guestName}` : "Il mio ordine";
  // where the choice stands, next to the title of the order
  const state = viewing
    ? ({ variant: "success", label: "Confermato" } as const)
    : orderId === null
      ? ({ variant: "light", label: "Non salvato" } as const)
      : changed
        ? ({ variant: "warning", label: "Modifiche da salvare" } as const)
        : ({ variant: "info", label: "Da confermare" } as const);
  const stateBadge = <MdsBadge variant={state.variant}>{state.label}</MdsBadge>;

  return (
    <div className="flex flex-col gap-y-400">
      {locked ? (
        <Notice>{lockedReason}</Notice>
      ) : (
        <>
          {guestName && (
            <Notice>
              Stai ordinando per <strong>{guestName}</strong>.
            </Notice>
          )}
          {/* a saved order can be deleted as it is, without emptying it first */}
          {orderId !== null && (
            <Notice
              action={
                <MdsButton
                  size="sm"
                  variant="error"
                  tone="weak"
                  icon="mi/outline/delete"
                  disabled={saving || removal.pending}
                  onClick={removal.ask}
                  label="Elimina l'ordine"
                />
              }
            >
              {initialConfirmed
                ? "Hai già confermato: puoi cambiare le scelte finché la comanda è aperta."
                : "Ordine salvato, non ancora confermato."}
            </Notice>
          )}
        </>
      )}
      {/* outside: it stays when the page reloads as locked after a refused deletion */}
      {removal.error && (
        <MdsText className="text-danger-fg">{removal.error}</MdsText>
      )}

      <MdsInput
        type="search"
        icon="mi/outline/search"
        placeholder="Cerca: crudo, cassone, salsiccia…"
        value={search}
        onMdsInputChange={(event) => setSearch(inputText(event))}
      />

      <CategoryChips
        categories={categories}
        selected={query ? undefined : category}
        chosen={chosen}
        onSelect={(id) => {
          // a category ends the search, otherwise choosing it would show nothing new
          setCategory(id);
          setSearch("");
        }}
      />

      {visible.length === 0 && (
        <MdsText variant={"info"}>
          Nessun piatto corrisponde a “{search}”.
        </MdsText>
      )}

      {visible.map((group) => (
        <section key={group.id} className="flex flex-col">
          <MdsText variant={"title"} typography={"h5"} className="pt-200">
            {group.name}
          </MdsText>
          {group.dishes.map((dish) => (
            <div
              key={dish.dish_id}
              className="border-0 border-b border-solid border-border-muted py-300"
            >
              <div className="flex items-center justify-between gap-x-400">
                <div className="flex flex-col">
                  <div className="flex items-center gap-x-200">
                    <MdsText className="font-semibold">{dish.name}</MdsText>
                    {dish.daily && (
                      <MdsBadge variant="orange">Del giorno</MdsBadge>
                    )}
                  </div>
                  {dish.description && (
                    <MdsText variant={"info"} typography={"detail"}>
                      {dish.description}
                    </MdsText>
                  )}
                  <MdsText variant={"info"} typography={"detail"}>
                    {formatEuro(dish.price)}
                  </MdsText>
                </div>
                {!locked && (
                  <Stepper
                    quantity={quantityOf(dish.dish_id)}
                    label={dish.name}
                    onChange={(delta) => changeQuantity(dish.dish_id, delta)}
                  />
                )}
              </div>
            </div>
          ))}
        </section>
      ))}

      <MdsText variant={"info"} typography={"detail"}>
        Prezzi dall&apos;ultimo menù del locale: al banco potrebbero essere
        diversi.
      </MdsText>

      {!locked && (count > 0 || hadDishes) && (
        // stays on top of the menu while scrolling, like the tabs
        <div className="sticky bottom-0 z-10 -mx-400 flex items-center justify-between gap-x-400 bg-surface-overlay px-400 py-300 shadow-md-up tablet:bottom-200 tablet:rounded-md">
          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-x-200 gap-y-50">
              <MdsText className="font-semibold">{title}</MdsText>
              {stateBadge}
            </div>
            <MdsText variant={"info"} typography={"detail"}>
              {count === 0
                ? "Nessun piatto"
                : `${count} ${count === 1 ? "piatto" : "piatti"}, ${formatEuro(total)}`}
            </MdsText>
          </div>
          <MdsButton
            onClick={() => setReviewing(true)}
            // yellow like "Ho scelto, conferma" while choices wait to be saved,
            // the plain light one while it only shows the order
            variant={viewing ? undefined : "secondary"}
            tone="weak"
            label={viewing ? "Visualizza ordine" : "Rivedi e conferma"}
          />
        </div>
      )}

      <MdsModal
        opened={reviewing}
        position="bottom"
        onMdsModalClose={() => setReviewing(false)}
      >
        {/* role is also set by mds-modal: in the markup it avoids a hydration mismatch */}
        <div
          slot="window"
          role="dialog"
          className="box-border flex max-h-[85vh] w-full max-w-[47.5rem] flex-col gap-y-300 overflow-auto rounded-t-lg bg-surface-overlay p-600"
        >
          <div className="flex items-center justify-between">
            <div className="flex flex-wrap items-center gap-x-300 gap-y-50">
              <MdsText variant={"title"} typography={"h4"}>
                {title}
              </MdsText>
              {stateBadge}
            </div>
            <MdsButton
              variant="light"
              size="sm"
              onClick={() => setReviewing(false)}
              label="Chiudi"
            />
          </div>

          {lines.length === 0 && (
            <MdsText variant={"info"}>Non hai scelto nulla.</MdsText>
          )}

          {lines.map((line) => {
            const dish = dishes.get(line.dishId);
            return (
              <div
                key={line.dishId}
                className="flex flex-col gap-y-200 border-0 border-b border-solid border-border-muted pb-300"
              >
                <div className="flex items-center justify-between gap-x-400">
                  <div className="flex flex-col">
                    <MdsText className="font-semibold">{dish?.name}</MdsText>
                    <MdsText variant={"info"} typography={"detail"}>
                      {formatEuro((dish?.price ?? 0) * line.quantity)}
                    </MdsText>
                  </div>
                  <Stepper
                    quantity={line.quantity}
                    label={dish?.name ?? ""}
                    onChange={(delta) => changeQuantity(line.dishId, delta)}
                  />
                </div>
                <MdsInput
                  type="text"
                  maxlength={80}
                  placeholder="Nota per la cucina (es. senza rucola, piada al farro)"
                  value={line.note}
                  onMdsInputChange={(event) =>
                    changeNote(line.dishId, inputText(event))
                  }
                />
              </div>
            );
          })}

          <div className="flex justify-between">
            <MdsText variant={"title"} typography={"h5"}>
              Totale
            </MdsText>
            <MdsText variant={"title"} typography={"h5"}>
              {formatEuro(total)}
            </MdsText>
          </div>

          <div className="flex flex-wrap justify-end gap-200">
            {/* the confirmation opens in place of this window, not over it */}
            {orderId !== null && (
              <MdsButton
                className="mr-auto"
                variant="error"
                tone="weak"
                icon="mi/outline/delete"
                disabled={saving || removal.pending}
                onClick={() => {
                  setReviewing(false);
                  removal.ask();
                }}
                label="Elimina l'ordine"
              />
            )}
            {lines.length > 0 && !viewing && (
              <>
                <MdsButton
                  variant="secondary"
                  tone="outline"
                  disabled={saving || removal.pending}
                  onClick={() => save(false)}
                  label="Salva senza confermare"
                />
                <MdsButton
                  variant="secondary"
                  tone="weak"
                  disabled={saving || removal.pending}
                  onClick={() => save(true)}
                  label="Ho scelto, conferma"
                />
              </>
            )}
          </div>
          <MdsText variant={"info"} typography={"detail"}>
            {viewing
              ? "Ordine confermato. Cambia un piatto o una nota per salvarlo di nuovo."
              : "Confermando, chi ha creato la comanda vede che hai finito."}
          </MdsText>
          {error && <MdsText className="text-danger-fg">{error}</MdsText>}
        </div>
      </MdsModal>

      {removal.dialog}
    </div>
  );
}
