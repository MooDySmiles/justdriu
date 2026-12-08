/**
 * Reads the menu that the food provider sends every day on WhatsApp, e.g.
 *
 *   PIADINA DELLA SETTIMANA BRESAOLA, FUNGHI E ZUCCHINE €.8,50
 *   STROZZAPRETI €. 10,00  con…      <- a dish with variants, all at that price
 *   -CARBONARA
 *   -RAGÙ
 *   CONTORNI €. 6,00                 <- a section, its dishes have no price
 *   💢 ERBETTE SALTATE
 *   MISTA CON INSALATINA €. 9,00
 *   + TONNO O MOZZARELLA +€.1,00     <- a variant: 10 €, the price or the surcharge
 *
 * The result is a proposal: the organizer reviews it before the menu is updated.
 */

export type ParsedMenuItem = {
  name: string;
  description: string;
  /** null when the message has no price for the dish */
  price: number | null;
};

const PRICE = /€\s*\.?\s*(\d{1,3})(?:[.,](\d{1,2}))?/;
const DECORATION = /[\p{Extended_Pictographic}\p{Emoji_Modifier}‍️*•]/gu;
const SECTIONS =
  /^(contorni|piatti freddi|insalatone( .*)?|linea .+|primi( piatti)?|secondi( piatti)?|dolci|golosita|bevande|le nostre carni)$/;
const PREPOSITION = /^(al|alla|alle|ai|agli|allo|all'|con|di|in)\b/i;

/** lower case and without accents */
const plain = (text: string) =>
  text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** "GRECA con insalata, Feta" -> "Greca con insalata, Feta": only words in capitals are lowered */
function sentenceCase(text: string) {
  const lowered = text.replace(/\p{L}+/gu, (word) =>
    word === word.toUpperCase() ? word.toLowerCase() : word,
  );
  return lowered.charAt(0).toUpperCase() + lowered.slice(1);
}

function cleanLine(line: string) {
  return line
    .replace(DECORATION, " ")
    .replace(/\s*\+\s*/g, " + ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[-–]\s*/, "");
}

/** text around a price: no trailing dots ("POLPETTINE.....") or separators */
const trimName = (text: string) => text.replace(/[\s.:,+-]+$/, "").trim();

function isSection(text: string) {
  return SECTIONS.test(plain(trimName(text)));
}

/** "LINEA POKÉ" -> "Poké"; other sections don't name their dishes */
function sectionPrefix(text: string) {
  const match = /^linea\s+(.+)$/i.exec(trimName(text));
  return match ? sentenceCase(match[1]!) : "";
}

/** lines like "TUTTI I NOSTRI PRIMI PIATTI:" or "LE NOSTRE CARNI.." close the current section */
const isHeading = (text: string) => /(:|\.\.)$/.test(text.trim());

/**
 * Long lines carry ingredients: "CAESAR SALAD, INSALATA CON POLLO..." becomes
 * name "Caesar salad" and description "insalata con pollo...".
 */
function splitName(text: string): { name: string; description: string } {
  const colon = text.indexOf(":");
  if (colon > 0 && wordCount(text.slice(0, colon)) <= 4) {
    return {
      name: sentenceCase(trimName(text.slice(0, colon))),
      description: sentenceCase(text.slice(colon + 1).trim()).toLowerCase(),
    };
  }
  if (wordCount(text) > 6) {
    const separators = [...text.matchAll(/,|\s+con\s+/gi)];
    const separator = separators.find(
      (match) => match[0] === "," || wordCount(text.slice(0, match.index)) >= 2,
    );
    if (separator?.index) {
      const rest = text.slice(separator.index + (separator[0] === "," ? 1 : 0));
      return {
        name: sentenceCase(trimName(text.slice(0, separator.index))),
        description: rest.trim().toLowerCase(),
      };
    }
  }
  return { name: sentenceCase(trimName(text)), description: "" };
}

function readPrice(match: RegExpExecArray) {
  return Number(`${match[1]}.${match[2] ?? "0"}`);
}

export function parseMenuMessage(message: string): ParsedMenuItem[] {
  const items: ParsedMenuItem[] = [];
  // "STROZZAPRETI con…" followed by its variants, or "CONTORNI €5" followed by its dishes
  let group: {
    prefix: string;
    price: number;
    kind: "variants" | "section";
    started: boolean;
  } | null = null;
  // last dish read, for its description and variants on the next lines
  let last: { item: ParsedMenuItem; base: string } | null = null;
  // a line without price that may get one from the next line ("CASSONE ALLE ROSOLE" / "€.5,00")
  let pending: string | null = null;
  let blank = true;

  const add = (text: string, price: number | null, prefix = "") => {
    const { name, description } = splitName(text);
    const item = {
      name: prefix
        ? `${prefix} ${name.charAt(0).toLowerCase()}${name.slice(1)}`
        : name,
      description,
      price,
    };
    items.push(item);
    return item;
  };

  for (const raw of message.split(/\r?\n/)) {
    const text = cleanLine(raw);
    if (!text) {
      if (group?.kind === "variants" && group.started) group = null;
      blank = true;
      last = null;
      pending = null;
      continue;
    }
    const consecutive = !blank;
    blank = false;

    const priceMatch = PRICE.exec(text);
    const before = priceMatch
      ? trimName(text.slice(0, priceMatch.index))
      : text;
    const after = priceMatch
      ? text.slice(priceMatch.index + priceMatch[0].length).trim()
      : "";

    if (!priceMatch) {
      if (isHeading(text)) {
        group = null;
        last = null;
        pending = null;
      } else if (
        group?.kind === "variants" &&
        (consecutive || !group.started)
      ) {
        add(text, group.price, group.prefix);
        group.started = true;
      } else if (consecutive && last) {
        last.item.description = [last.item.description, text.toLowerCase()]
          .filter(Boolean)
          .join(", ");
      } else if (group?.kind === "section") {
        const item = add(text, group.price, group.prefix);
        last = { item, base: item.name };
      } else {
        pending = text;
      }
      continue;
    }

    const price = readPrice(priceMatch);

    if (!before) {
      // price alone on its line: it belongs to the line above
      if (pending && consecutive) {
        if (isSection(pending)) {
          group = {
            prefix: sectionPrefix(pending),
            price,
            kind: "section",
            started: false,
          };
        } else {
          const item = add(pending, price);
          last = { item, base: item.name };
        }
      }
      pending = null;
      continue;
    }
    pending = null;

    if (/^con\b/i.test(after) || /\bcon\s*(…|\.\.\.)?$/i.test(before)) {
      group = {
        prefix: sentenceCase(
          trimName(before.replace(/\bcon\s*(…|\.\.\.)?$/i, "")),
        ),
        price,
        kind: "variants",
        started: false,
      };
      last = null;
    } else if (isSection(before)) {
      group = {
        prefix: sectionPrefix(before),
        price,
        kind: "section",
        started: false,
      };
      last = null;
    } else if (group?.kind === "variants" && (consecutive || !group.started)) {
      add(before, price, group.prefix);
      group.started = true;
    } else if (
      consecutive &&
      last &&
      (text.startsWith("+") || PREPOSITION.test(before))
    ) {
      // "+ TONNO O MOZZARELLA €10" or "AL TARTUFO €13,50" under the dish above
      const variant = before.replace(/^\+\s*/, "");
      const extra = text.startsWith("+");
      // the food provider writes "+€" for the whole price ("+ TONNO +€.10,00" under a
      // dish at 9 €) and for the surcharge ("+ TONNO +€.1,00"): a dish with something
      // more can't cost less than the dish, so a lower price is the surcharge
      const base = last.item.price;
      const total =
        extra && base !== null && price < base
          ? Math.round((base + price) * 100) / 100
          : price;
      add(variant, total, extra ? `${last.base} +` : last.base);
    } else {
      const item = add(before, price);
      last = { item, base: item.name };
    }
  }

  return items;
}

const STOPWORDS = new Set([
  "di",
  "con",
  "e",
  "ed",
  "al",
  "alla",
  "alle",
  "ai",
  "agli",
  "allo",
  "all",
  "a",
  "in",
  "da",
  "del",
  "della",
  "dei",
  "delle",
  "il",
  "la",
  "lo",
  "le",
  "i",
  "gli",
  "o",
  "per",
  "su",
  "sul",
  // "Tagliatelle pomodoro fresco" is not "Tagliatelle ai porcini freschi"
  "fresco",
  "fresca",
  "freschi",
  "fresche",
]);
/** dishes that share fillings: "Piadina bresaola" is not "Bresaola, rucola e grana" */
const KINDS = new Set(["piad", "roto", "cass"]);

/** significant words, cut to 4 letters so "gratè" matches "gratinate" */
function tokens(text: string) {
  return plain(text)
    .replace(/[^a-z]+/g, " ")
    .split(" ")
    .filter((word) => word.length >= 2 && !STOPWORDS.has(word))
    .map((word) => word.slice(0, 4));
}

/** lower case, no accents, only letters and digits: "Mista con insalatina!" -> "mista con insalatina" */
const sameName = (text: string) =>
  plain(text)
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/**
 * The dish with the same name, otherwise the one with the most similar name, if similar enough.
 * Matching is approximate: the organizer can change it before saving.
 * @param dishes in order of preference: the first one with the same name wins
 * @returns null also when several dishes are equally similar ("Cappelletti" against
 * "Cappelletti in brodo" and "Cappelletti al ragù"), so no price changes by chance
 */
export function matchDish<T extends { name: string }>(
  name: string,
  dishes: T[],
) {
  // the same name before the ties: "Mista con insalatina" is as similar to "Insalatona
  // mista" as to itself, and every import created it again
  const exact = sameName(name);
  const same = exact && dishes.find((dish) => sameName(dish.name) === exact);
  if (same) return same;

  const wanted = tokens(name);
  let best: T | null = null;
  let bestScore = 0;
  let ties = 0;
  for (const dish of dishes) {
    const candidate = tokens(dish.name);
    if (!candidate.length || !wanted.length) continue;
    if (KINDS.has(candidate[0]!) && !wanted.includes(candidate[0]!)) continue;
    const wantedWords = new Set(wanted);
    const common = new Set(wanted.filter((word) => candidate.includes(word)))
      .size;
    // "Cappelletti alla nutella" is not "Nutellino": two words in common when there are two
    if (common < Math.min(2, wantedWords.size)) continue;
    const score = (2 * common) / (wantedWords.size + new Set(candidate).size);
    if (Math.abs(score - bestScore) < 1e-9) {
      ties++;
    } else if (score > bestScore) {
      best = dish;
      bestScore = score;
      ties = 0;
    }
  }
  return bestScore >= 0.6 && ties === 0 ? best : null;
}

/** "9,50" or "9.5" -> 9.5; null when it is not a price */
export function parsePrice(text: string): number | null {
  const match = /^\s*€?\s*(\d{1,3})(?:[.,](\d{1,2}))?\s*€?\s*$/.exec(text);
  return match ? Number(`${match[1]}.${match[2] ?? "0"}`) : null;
}
