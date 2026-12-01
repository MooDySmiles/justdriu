import Link from "next/link";
import { Fragment } from "react";
import { type Tables } from "types/database";
import CommandCard from "./command_card";
import { MdsText } from "@maggioli-design-system/magma-react";

export default async function CommandList({
  title,
  commands,
}: Readonly<{
  title: string;
  commands: Tables<"command">[];
}>) {
  return (
    <Fragment>
      <MdsText typography="h2">{title}</MdsText>
      <div className="flex flex-wrap gap-y-600 mobile:justify-between tablet:gap-x-600">
        {commands?.map((command: Tables<"command">) => (
          <Link
            key={command.id}
            href={`dashboard/command/${command.id}`}
            className="text-inherit no-underline"
          >
            <CommandCard command={command} />
          </Link>
        ))}
      </div>
    </Fragment>
  );
}
