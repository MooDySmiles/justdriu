/**
 * ! Executing this script will delete all data in your database and seed it with 2 auth_users.
 * ! Make sure to adjust the script to your needs.
 * Use any TypeScript runner to run this script, for example: `npx tsx seed.ts`
 * Learn more about the Seed Client by following our guide: https://docs.snaplet.dev/seed/getting-started
 */
import { createSeedClient } from "@snaplet/seed";
import { createClient } from "@supabase/supabase-js";
import { copycat } from "@snaplet/copycat";
import { readFileSync } from "node:fs";
import postgres from "postgres";
import { type Tables } from "./types/database";

// workaround per il problema che vengono generati timestamp se il tipo di dato nel db è timetz
const time = (ctx) =>
  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access
  new Date(copycat.dateString(ctx.seed)).toLocaleTimeString();

const main = async () => {
  // sovrascrivo le funzioni di default per la generazione delle colonne dove il tipo è timetz
  const seed = await createSeedClient({
    models: {
      profile: {
        data: { preferred_ship_hour: time },
      },
      command: {
        data: {
          end_hour: time,
          status: "open",
          sent_at: null,
          contact_phone: (ctx) => copycat.phoneNumber(ctx.seed),
          // only the example command has the message of the food provider
          menu_message: null,
          menu_message_at: null,
        },
      },
      food_provider: {
        data: {
          open_hour_1: time,
          close_hour_1: time,
          open_hour_2: time,
          close_hour_2: time,
        },
      },
    },
  });

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );

  const PASSWORD = "testuser";
  // Reset our database to start from a clean state
  await seed.$resetDatabase();

  // Creating a pool of users with common attributes
  for (let i = 0; i < 5; i++) {
    const fullName = copycat.fullName(i);
    await supabase.auth.signUp({
      email: `user${i}@test.com`,
      password: PASSWORD,
      options: {
        data: { username: `user${i}`, full_name: fullName },
      },
    });
  }

  // Retrieving profiles for linking with new data
  const { data: databaseProfiles } = await supabase.from("profile").select();
  const profile =
    databaseProfiles?.map((profile: Tables<"profile">) => ({
      avatarUrl: profile.avatar_url,
      id: profile.id,
      full_name: profile.full_name,
      user_name: profile.username,
    })) ?? [];

  // Menù reale della Piadineria Amarcord, lo stesso file si può caricare a mano con psql
  const sql = postgres("postgresql://postgres:postgres@localhost:54322/postgres");
  await sql.file("supabase/seeds/amarcord_menu.sql");
  const food_provider = await sql<Tables<"food_provider">[]>`select * from food_provider`;
  const dish = await sql<Tables<"dish">[]>`select * from dish order by id`;
  await sql.end();

  // la prima è la comanda di esempio: ha il messaggio del menù del giorno che il locale
  // ha mandato il 3 novembre, quello da cui vengono i prezzi di amarcord_menu.sql
  const menuMessage = readFileSync(
    "supabase/seeds/amarcord_message.txt",
    "utf8",
  ).trim();
  const { command } = await seed.command(
    (x) =>
      x(3, ({ index }) =>
        index === 0
          ? {
              menu_message: menuMessage,
              menu_message_at: new Date().toISOString(),
            }
          : {},
      ),
    {
      connect: {
        profile,
        food_provider,
      },
    },
  );

  // un ordine per persona in ogni comanda (indice univoco su command_id, profile_id)
  const { order } = await seed.order(
    command.flatMap((c, commandIndex) =>
      profile
        .filter((_, profileIndex) => (profileIndex + commandIndex) % 2 === 0)
        .map((p) => ({
          command_id: c.id,
          profile_id: p.id,
          guest_name: null,
          confirmed: false,
        })),
    ),
  );
  // due piatti diversi per ordine
  await seed.order_dish(
    order.flatMap((o, orderIndex) =>
      [orderIndex * 7, orderIndex * 7 + 3].map((position, lineIndex) => ({
        order_id: o.id,
        dish_id: dish[position % dish.length]!.id,
        quantity: lineIndex + 1,
        note: null,
      })),
    ),
  );

  process.exit();
};

main();
