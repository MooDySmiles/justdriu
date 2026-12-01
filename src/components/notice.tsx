import { MdsText } from "@maggioli-design-system/magma-react";

/** Short message with an accent bar on the left: command sent, choices closed... */
export default function Notice({
  children,
  action,
}: Readonly<{ children: React.ReactNode; action?: React.ReactNode }>) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-200 rounded-r-lg border-0 border-l-4 border-solid border-variant-secondary-08 bg-tone-neutral-09 px-400 py-300">
      <MdsText>{children}</MdsText>
      {action}
    </div>
  );
}
