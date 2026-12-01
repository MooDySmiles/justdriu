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
    <nav className="sticky top-0 z-10 flex border-0 border-b border-solid border-tone-neutral-08 bg-theme-default-07-primary-background">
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
