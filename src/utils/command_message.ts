import { type Enums } from "types/database";

export const PAYMENT_LABELS: Record<Enums<"payment_method">, string> = {
  satispay: "Satispay",
  card: "Carta",
  cash: "Contanti",
};

const PAYMENT_SENTENCES: Record<Enums<"payment_method">, string> = {
  satispay: "Richiedo pagamento con Satispay.",
  card: "Richiedo pagamento con carta.",
  cash: "Pago in contanti al ritiro.",
};

export type MessageLine = {
  name: string;
  quantity: number;
  note: string | null;
};

export type MessageOrder = {
  person: string;
  lines: MessageLine[];
};

export type MessageHeader = {
  /** already formatted, e.g. "13.00" */
  deliveryTime: string;
  deliveryAddress: string;
  contactName: string;
  contactPhone: string;
  paymentMethod: Enums<"payment_method">;
};

const euro = new Intl.NumberFormat("it-IT", {
  style: "currency",
  currency: "EUR",
});

export function formatEuro(value: number) {
  return euro.format(value);
}

function describeLine(line: MessageLine) {
  const quantity = line.quantity > 1 ? `${line.quantity}x ` : "";
  const note = line.note ? ` (${line.note})` : "";
  return `${quantity}${line.name}${note}`;
}

/**
 * Same dishes with the same note are merged into a single line,
 * so the food provider reads "3x Piadina crudo" instead of three lines.
 */
function aggregate(orders: MessageOrder[]): MessageLine[] {
  const lines = new Map<string, MessageLine>();
  for (const line of orders.flatMap((order) => order.lines)) {
    const note = line.note?.trim() ?? "";
    const key = `${line.name}|${note.toLowerCase()}`;
    const current = lines.get(key);
    if (current) current.quantity += line.quantity;
    else
      lines.set(key, {
        name: line.name,
        quantity: line.quantity,
        note: note || null,
      });
  }
  return Array.from(lines.values());
}

/**
 * Text to send to the food provider (WhatsApp or copy and paste).
 * @param byPerson writes the name of each colleague next to their dishes instead of merging them
 */
export function buildCommandMessage(
  header: MessageHeader,
  orders: MessageOrder[],
  byPerson = false,
) {
  const withDishes = orders.filter((order) => order.lines.length > 0);
  const rows = byPerson
    ? withDishes.map(
        (order) =>
          `* ${order.person}: ${order.lines.map(describeLine).join(", ")}`,
      )
    : aggregate(withDishes).map((line) => `* ${describeLine(line)}`);

  return [
    `Ciao, volevo ordinare per le ore ${header.deliveryTime} - ${header.deliveryAddress}.`,
    `${header.contactName} ${header.contactPhone}`.trim(),
    rows.length ? rows.join("\n") : "* (nessun piatto ancora)",
    PAYMENT_SENTENCES[header.paymentMethod],
  ].join("\n\n");
}
