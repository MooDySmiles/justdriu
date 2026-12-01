import { MdsImg, MdsText } from "@maggioli-design-system/magma-react";
import Link from "next/link";

export default function HomeBtn() {
  return (
    <Link href={"/dashboard"} className="no-underline inline-flex items-center text-inherit">
      <MdsImg src="/favicon.ico"/>
      <MdsText typography="h2" className="text-justdriu italic">JustDriu</MdsText>
    </Link>
  );
}
