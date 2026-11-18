import DishPage from "@/components/command/dish_page";
import { Summary } from "@/components/command/summary";
import { MdsTab, MdsTabItem, MdsText } from "@maggioli-design-system/magma-react";
import { getDishTypeForProvider, getMenu } from "@utils/supabase/api/menu";
import { createClient } from "@utils/supabase/server";
import { type Tables } from "types/database";
import { type Functions } from "types/database-functions";

export default async function MenuPage({
  params,
}: Readonly<{
  params: Promise<{ id: string }>;
}>) {
  const { id: providerid } = await params;
  const client = await createClient();
  const { data: menu, error } = await getMenu(client, parseInt(providerid));
  const { data: dishType, error: tError } = await getDishTypeForProvider(
    client,
    parseInt(providerid),
  );
  if (error) console.log(error.message);
  if (tError) console.log(tError.message);

  const orderedDish = orderDishByType(menu, dishType);

  return (
    <>
      <div className="flex justify-between">
        <MdsText typography="h2">Menu</MdsText>
        <Summary dishs={menu}></Summary>
      </div>

      {!tError ? (
        <MdsTab>
          {dishType.map((type, index) => {
            return (
              <MdsTabItem key={type.id} id={type.id.toString()} selected={index===0}>
                {type.type}
              </MdsTabItem>
            );
          })}
          {!error ? (
            orderedDish.map((od) => {
              return (
                <div slot="content" key={od.typeId}>
                  <DishPage dishs={od.dishs}></DishPage>
                </div>
              );
            })
          ) : (
            <div>Impossibile recuperare i piatti, riprovare più tardi </div>
          )}
        </MdsTab>
      ) : (
        <div>Impossibile recuperare i tipi dei piatti, riprovare più tardi</div>
      )}
    </>
  );
}

function orderDishByType(
  dish: Functions<"menu"> | null,
  dishType: Tables<"dish_type">[],
): { typeId: number; dishs: Functions<"menu"> }[] {
  if (dish === null) return [];
  return dishType.map((t) => {
    return { typeId: t.id, dishs: dish.filter((d) => d.type_id === t.id) };
  });
}
