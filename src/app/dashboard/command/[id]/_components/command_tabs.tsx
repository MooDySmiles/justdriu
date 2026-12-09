"use client";

import { MdsText } from "@maggioli-design-system/magma-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";

/**
 * "Scegli" (the menu) and "Riepilogo" (who ordered, message) of a command, over
 * the page of the active tab (`children`).
 *
 * A click answers at once: the clicked tab becomes the active one and the page
 * still on screen fades, until the new one arrives from the server and takes its
 * place. No skeleton in between (`loading.tsx`): React keeps a fallback on screen
 * for at least 300 ms, more than these pages usually take to arrive.
 */
export default function CommandTabs({
  commandId,
  people,
  children,
}: Readonly<{ commandId: number; people: number; children: React.ReactNode }>) {
  const pathname = usePathname();
  const router = useRouter();
  // the navigation runs in the transition: `loading` and the optimistic tab last
  // as long as it does, and go back by themselves if it does not complete
  const [loading, startTransition] = useTransition();
  const [current, setCurrent] = useOptimistic(pathname);
  const base = `/dashboard/command/${commandId}`;
  const tabs = [
    { href: `${base}/order`, label: "Scegli" },
    { href: base, label: people ? `Riepilogo (${people})` : "Riepilogo" },
  ];

  return (
    <>
      {/* stays on top of the page while scrolling: lifted over the canvas with a
          shadow, edge to edge on a phone, a floating panel from the tablet up */}
      <nav className="sticky top-0 z-10 -mx-400 flex bg-surface-overlay px-400 shadow-md tablet:top-200 tablet:rounded-md">
        {tabs.map((tab) => {
          const active = current === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              // only for a navigation in the page: a click that opens a new
              // browser tab stays a plain link
              onNavigate={(event) => {
                event.preventDefault();
                startTransition(() => {
                  setCurrent(tab.href);
                  router.push(tab.href);
                });
              }}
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

      <div
        aria-busy={loading}
        className={`transition-opacity ${loading ? "pointer-events-none opacity-40" : ""}`}
      >
        {children}
      </div>
    </>
  );
}
