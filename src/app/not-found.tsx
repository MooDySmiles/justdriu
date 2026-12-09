import NotFoundMessage from "@/components/not_found_message";
import { type Metadata } from "next";

export const metadata: Metadata = { title: "Pagina non trovata · Just Driù" };

/** 404 of the app: any address that is not a page, and every `notFound()` without a closer page */
export default function NotFound() {
  return (
    <div className="mx-auto box-border flex min-h-full w-full max-w-[47.5rem] flex-col justify-center px-400">
      <NotFoundMessage title="Pagina non trovata">
        L&apos;indirizzo che hai aperto non esiste, o la pagina è stata
        spostata.
      </NotFoundMessage>
    </div>
  );
}
