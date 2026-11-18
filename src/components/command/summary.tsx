"use client";
import { MdsButton, MdsModal, MdsTable, MdsTableCell, MdsTableHeader, MdsTableRow, MdsText } from "@maggioli-design-system/magma-react";
import { Fragment, useEffect, useState } from "react";
import { type Functions } from "types/database-functions";

type SelectedDish = {
  id: string;
  quantity: number;
};
export function Summary({
  dishs,
}: Readonly<{ dishs: Functions<"menu"> | null }>) {
  const [selectedDish, setSelectedDish] = useState({} as SelectedDish[]);

  useEffect(() => {
    const selectedDish = Array.from(document.querySelectorAll("mds-input"))
      .filter((input) => input.value && parseInt(input.value) > 0)
      .map((input) => ({ id: input.id, quantity: parseInt(input.value!) }));
    console.log(selectedDish);
    // TODO order flow: replace the DOM scraping with state lifted from the dish inputs
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedDish(selectedDish);
  }, []);

  function getTotal() {
    // return selectedDish.map((d) => d.quantity).reduce((q1, q2) => q1 + q2, 0);
    return 0;
  }

  function setModal(open = false) {
    document
      .querySelector("#modal_summary")
      ?.setAttribute("opened", open.toString());
  }

  function order() {
    // TODO ORDER
    console.log("TODO order");
  }

  return (
    <Fragment>
      <MdsButton variant="success" onClick={() => setModal(true)}>
        Procedi all&apos;ordine
      </MdsButton>

      <MdsModal id="modal_summary" position="center">
        <div slot="window" className="bg-theme-default-07-primary-background p-400 rounded-lg flex flex-col gap-200  min-h-5600">
          <MdsText>Riepilogo</MdsText>
          <MdsTable className="flex-1">
            <MdsTableHeader>
              <MdsTableCell>Piatto</MdsTableCell>
              <MdsTableCell>Quantita</MdsTableCell>
              <MdsTableCell>Prezzo</MdsTableCell>
            </MdsTableHeader>
            {/* {selectedDish.map((current) => {
            const d = dishs?.find((d) => d.dish_id === parseInt(current.id));
            return (
              <MdsTableRow key={current.id}>
                <MdsTableCell>{d?.name}</MdsTableCell>
                <MdsTableCell>{current.quantity}</MdsTableCell>
                <MdsTableCell>{d?.price}</MdsTableCell>
              </MdsTableRow>
            );
          })} */}
            <MdsTableRow>
              <MdsTableCell>Totale</MdsTableCell>
              <MdsTableCell></MdsTableCell>
              <MdsTableCell>{getTotal()}</MdsTableCell>
            </MdsTableRow>
          </MdsTable>
          <div className="flex gap-100 justify-between">
            <MdsButton variant="error" onClick={() => setModal(false)}>
              Annulla
            </MdsButton>
            <MdsButton variant="success" onClick={() => order()}>
              Conferma Ordine
            </MdsButton>
          </div>
        </div>
      </MdsModal>
    </Fragment>
  );
}
