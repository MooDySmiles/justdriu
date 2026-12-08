import { type OrderLine } from "@utils/supabase/api/order";
import { type Functions } from "types/database-functions";
import { type Flash } from "./flash";

type MenuDish = Functions<"menu">[number];

type Rule = {
  /** Parts of the dish name */
  name?: string[];
  /** Parts of the category name */
  type?: string[];
  daily?: boolean;
  /** Only with exactly this quantity */
  quantity?: number;
  symbol: string;
  text: string;
};

const RULES: Rule[] = [
  {
    name: ["c3RyYXRpIHNhbHNpY2NpYSBlIGdyYXRl"],
    quantity: 2,
    symbol: "8J+Rjw==",
    text: "Q29tcGxpbWVudGkgdmVkbyBjaGUgcHJlbmRpIGlsIHNvbGl0byE=",
  },
  {
    type: ["cGlhdHRpIGRlbCBnaW9ybm8="],
    daily: true,
    symbol: "8J+roQ==",
    text: "QWghIG9nZ2kgdnVvaSBmYXJlIGlsIHRlbWVyYXJpby4=",
  },
  {
    name: ["aW5zYWxhdA==", "c2FsYWQ="],
    symbol: "8J+llw==",
    text: "Q29udGludWEgY29zaSBjb24gbGEgZGlldGEg8J+YiSE=",
  },
  {
    name: ["bnV0ZWxsaW4="],
    symbol: "8J+kpA==",
    text: "R3JhbiBiZWxsYSBzY2VsdGEgaWwgbnV0ZWxsaW5vIPCfpKQ=",
  },
];

const decode = (value: string) =>
  new TextDecoder().decode(
    Uint8Array.from(atob(value), (char) => char.charCodeAt(0)),
  );

/** lower case and without accents */
const normalize = (text: string) =>
  text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

const includesAny = (text: string, parts: string[] | undefined) =>
  (parts ?? []).some((part) => normalize(text).includes(decode(part)));

function matches(rule: Rule, dish: MenuDish, quantity: number) {
  if (rule.quantity !== undefined && rule.quantity !== quantity) return false;
  return (
    includesAny(dish.name, rule.name) ||
    includesAny(dish.type, rule.type) ||
    (rule.daily === true && dish.daily)
  );
}

/** Message for who confirms the order, depending on the chosen dishes */
export function orderMessage(
  lines: OrderLine[],
  dishes: Map<number, MenuDish>,
): Flash | undefined {
  const rules = RULES.filter((rule) =>
    lines.some((line) => {
      const dish = dishes.get(line.dishId);
      return dish !== undefined && matches(rule, dish, line.quantity);
    }),
  );
  if (rules.length === 0) return undefined;
  return {
    symbol: decode(rules[0]!.symbol),
    messages: rules.map((rule) => decode(rule.text)),
  };
}
