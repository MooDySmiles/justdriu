import { MdsImg, MdsText } from "@maggioli-design-system/magma-react";
import Link from "next/link";

export default function HomeBtn() {
  return (
    <Link
      href={"/dashboard"}
      className="inline-flex items-center text-inherit no-underline"
    >
      {/* magma 2 does not size mds-img: without a size it grew to 104px */}
      <MdsImg src="/favicon.ico" className="size-1200" />
      <MdsText
        typography="h2"
        className="whitespace-nowrap text-justdriu italic"
      >
        JustDriu
      </MdsText>
    </Link>
  );
}
