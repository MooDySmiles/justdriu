"use client";

import { MdsText } from "@maggioli-design-system/magma-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** "Scegli" (the menu) and "Riepilogo" (who ordered, message) of a command */
export default function CommandTabs({
  commandId,
  people,
}: Readonly<{ commandId: number; people: number }>) {
  const pathname = usePathname();
  const base = `/dashboard/command/${commandId}`;
  const tabs = [
    { href: `${base}/order`, label: "Scegli" },
    { href: base, label: people ? `Riepilogo (${people})` : "Riepilogo" },
  ];

  return (
    // stays on top of the page while scrolling: grey like the top bar and with a shadow,
    // edge to edge on a phone, a floating panel from the tablet up
    <nav className="sticky top-0 z-10 -mx-400 flex bg-tone-neutral-09 px-400 shadow-md tablet:top-200 tablet:rounded-xl">
      {tabs.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`flex-1 border-0 border-b-4 border-solid py-300 text-center text-inherit no-underline ${
              active
                ? "border-variant-secondary-08"
                : "border-transparent opacity-60"
            }`}
          >
            <MdsText className="font-semibold">{tab.label}</MdsText>
          </Link>
        );
      })}
    </nav>
  );
}
