"use client";

import { logout } from "@/server/logout";
import { MdsText } from "@maggioli-design-system/magma-react";

export default function LogoutBtn() {
  return (
    <MdsText className="cursor-pointer" onClick={() => logout()}>
      Esci
    </MdsText>
  );
}
