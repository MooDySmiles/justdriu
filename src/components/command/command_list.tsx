import { MdsText } from "@maggioli-design-system/magma-react";
import { type Tables } from "types/database";
import CommandCard from "./command_card";

export default function CommandList({
  title,
  commands,
  empty,
}: Readonly<{
  title: string;
  commands: Tables<"command">[];
  /** shown when there are no commands; without it the list is still shown empty */
  empty?: string;
}>) {
  return (
    <section className="flex flex-col gap-y-300">
      <MdsText variant={"title"} typography={"h4"}>
        {title}
      </MdsText>
      {commands.length === 0 && empty ? (
        <MdsText variant={"info"}>{empty}</MdsText>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-y-200 p-0">
          {commands.map((command) => (
            <li key={command.id}>
              <CommandCard command={command} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
