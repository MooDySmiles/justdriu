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

  // magma 1.12: mds-input validates when its value changes, also before componentDidLoad,
  // when its validation manager does not exist yet, and throws
  // "Cannot read properties of undefined (reading 'validator')". Before the load there
  // is nothing to validate: skip it until it is fixed upstream.
  void customElements.whenDefined("mds-input").then(() => {
    type MdsInputInternals = {
      inputValidation?: unknown;
      isValid?: boolean;
      validateInput?: () => boolean;
    };
    const proto = customElements.get("mds-input")?.prototype as
      | MdsInputInternals
      | undefined;
    const validateInput = proto?.validateInput;
    if (!proto || !validateInput) return;
    proto.validateInput = function (this: MdsInputInternals) {
      return this.inputValidation
        ? validateInput.call(this)
        : (this.isValid ?? true);
    };
  });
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
