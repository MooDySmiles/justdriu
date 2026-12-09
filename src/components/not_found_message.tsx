import { MdsButton, MdsText } from "@maggioli-design-system/magma-react";
import Link from "next/link";

/** What was not found and why, with the way back to the home */
export default function NotFoundMessage({
  title,
  children,
}: Readonly<{ title: string; children: React.ReactNode }>) {
  return (
    <div className="flex flex-col items-center gap-y-300 py-800 text-center">
      <span aria-hidden="true" className="text-[3.25rem] leading-[1.2]">
        🍽️
      </span>
      <MdsText variant={"title"} typography={"h3"}>
        {title}
      </MdsText>
      <MdsText variant={"info"}>{children}</MdsText>
      <Link href={"/dashboard"} className="pt-200">
        <MdsButton icon="mi/outline/home" label="Torna alla home" />
      </Link>
    </div>
  );
}
