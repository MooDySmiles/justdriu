"use client";

import "@/utils/mds_components";
import { useEffect } from "react";

import dayjs from "dayjs";
import "dayjs/locale/it";

// mds-icon reads the base path of the svg files when it mounts: set in an effect it
// arrived too late, and the icons of the first page of a session were not drawn
if (typeof window !== "undefined") {
  try {
    sessionStorage.setItem("mdsIconSvgPath", `/svg/`);
  } catch {
    // storage unavailable (e.g. blocked by the browser): icons can't be loaded anyway
  }
}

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
