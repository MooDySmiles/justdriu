"use client";

import { type Flash, takeFlash } from "@/utils/flash";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Popup from "./popup";

/** Shows the message left for this page by the previous one, once */
export default function FlashPopup({ label }: Readonly<{ label: string }>) {
  const pathname = usePathname();
  const [flash, setFlash] = useState<Flash>();
  const [opened, setOpened] = useState(false);

  // a layout stays mounted between its pages: look again at every navigation
  useEffect(() => {
    // after the page has rendered, so the popup opens over the new page
    const timer = setTimeout(() => {
      const pending = takeFlash();
      if (!pending) return;
      setFlash(pending);
      setOpened(true);
    }, 300);
    return () => clearTimeout(timer);
  }, [pathname]);

  return (
    <Popup
      opened={opened}
      label={label}
      symbol={flash?.symbol}
      onClose={() => setOpened(false)}
    >
      {flash?.messages.map((message) => <span key={message}>{message}</span>)}
    </Popup>
  );
}
