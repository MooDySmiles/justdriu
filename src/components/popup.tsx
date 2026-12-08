"use client";

import {
  MdsBanner,
  MdsButton,
  MdsModal,
} from "@maggioli-design-system/magma-react";
import { type CSSProperties } from "react";

// the secondary yellow of the app, with its darkest tone for the text
const colors = {
  "--mds-banner-background": "rgb(var(--variant-secondary-09))",
  "--mds-banner-color": "rgb(var(--variant-secondary-01))",
} as CSSProperties;

/**
 * Message shown over the page, in the middle of the screen, until it is closed:
 * a banner as the window of a modal.
 */
export default function Popup({
  opened,
  label,
  symbol,
  children,
  onClose,
}: Readonly<{
  opened: boolean;
  /** Name of the dialog for the screen readers */
  label: string;
  /** Emoji shown large above the message */
  symbol?: string;
  children: React.ReactNode;
  onClose: () => void;
}>) {
  return (
    <MdsModal
      opened={opened}
      position="center"
      animation="3d"
      accessibleName={label}
      onMdsModalClose={onClose}
    >
      <MdsBanner
        slot="window"
        variant="light"
        className="max-w-[22.5rem] -rotate-2"
        style={colors}
      >
        <div className="flex flex-col items-center gap-y-300 text-center font-title text-lg font-bold">
          {symbol && (
            <span aria-hidden="true" className="text-[3.25rem] leading-[1.2]">
              {symbol}
            </span>
          )}
          {children}
          <MdsButton
            className="self-center"
            variant="dark"
            label="Ok"
            onClick={onClose}
          />
        </div>
      </MdsBanner>
    </MdsModal>
  );
}
