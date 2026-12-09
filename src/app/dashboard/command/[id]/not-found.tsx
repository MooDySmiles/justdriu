import NotFoundMessage from "@/components/not_found_message";

/**
 * 404 of the pages of a command: the link is wrong, or the command was deleted,
 * also while the user was on it (the realtime refresh of the page ends here).
 */
export default function CommandNotFound() {
  return (
    <NotFoundMessage title="Comanda non trovata">
      Questa comanda non esiste o è stata eliminata.
    </NotFoundMessage>
  );
}
