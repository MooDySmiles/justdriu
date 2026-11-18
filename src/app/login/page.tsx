"use client";

import "@/utils/mds_components";

import GoogleAuth from "./google";
import { MdsText } from "@maggioli-design-system/magma-react";

export default function Login() {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-y-400">
      <MdsText className="text-center" typography={"h1"} variant={"title"}>
        Benvenuto, effettua l&apos;accesso
      </MdsText>
      <GoogleAuth></GoogleAuth>
    </div>
  );
}
