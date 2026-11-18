import { MdsInput, MdsText } from "@maggioli-design-system/magma-react";
import { type Functions } from "types/database-functions";

export default function DishPage({
  dishs,
}: Readonly<{
  dishs: Functions<"menu">;
}>) {

  return (
    <div className="grid gap-200">
      <div className="grid gap-400 items-center bg-justdriu-09 rounded-md px-100" style={{gridTemplateColumns: "1fr 3fr 0.5fr 0.5fr 0.5fr"}}>
            <MdsText>Piatto</MdsText>
            <MdsText>Descrizione</MdsText>
            <MdsText typography='detail'>Prezzo</MdsText>
            {/* <mds-button icon="mi/baseline/minus" onClick={() => count(d.dish_id, false)}></mds-button> */}
            <MdsText>Quantità</MdsText>
            {/* <mds-button icon="mi/baseline/plus" onClick={() => count(d.dish_id, true)}></mds-button> */}
      </div>
      {dishs.map((d) => {
        return (
          <div key={d.dish_id} className="grid gap-400 items-center" style={{gridTemplateColumns: "1fr 3fr 0.5fr 0.5fr 0.5fr"}}>
            <MdsText>{d.name}</MdsText>
            <MdsText>{d.description}</MdsText>
            <MdsText>{d.price.toFixed(2)}€</MdsText>
            {/* <mds-button icon="mi/baseline/minus" onClick={() => count(d.dish_id, false)}></mds-button> */}
            <MdsInput type="number" placeholder="0" id={'dish_'+d.dish_id}></MdsInput>
            {/* <mds-button icon="mi/baseline/plus" onClick={() => count(d.dish_id, true)}></mds-button> */}
          </div>
        );
      })}
    </div>
  );
}
