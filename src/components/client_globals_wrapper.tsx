"use client";

import { IconsSetService } from "@maggioli-design-system/magma";
import { useEffect } from "react";

import dayjs from "dayjs";
import "dayjs/locale/it";

// where mds-icon fetches the svg files written by iconsauce. Set when the module loads,
// before the first icon: set in an effect it arrived after the icons of the first page,
// which asked for /mi/... first and got a 404. On the server it stores nothing.
if (typeof window !== "undefined") IconsSetService.setSvgPath("/svg/");

export default function ClientGlobalsWrapper({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  useEffect(() => {
    dayjs.locale("it");
  }, []);

  return <>{children}</>;
}
