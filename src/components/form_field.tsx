import { MdsText } from "@maggioli-design-system/magma-react";

/** Label, field, hint and validation error of a form field */
export default function FormField({
  label,
  required = false,
  error,
  hint,
  children,
}: Readonly<{
  label: string;
  /**
   * marks the label with an asterisk. The magma inputs get no `required`: their own
   * marker is a dot that is green also on empty fields, and would duplicate this one
   */
  required?: boolean;
  error?: string[];
  hint?: string;
  children: React.ReactNode;
}>) {
  return (
    <div className="flex flex-col gap-y-50">
      <MdsText variant={"info"} typography={"detail"} className="font-semibold">
        {label}
        {required && (
          <>
            <span className="text-status-error" aria-hidden="true">
              {" "}
              *
            </span>
            <span className="sr-only"> (obbligatorio)</span>
          </>
        )}
      </MdsText>
      {children}
      {hint && (
        <MdsText variant={"info"} typography={"detail"}>
          {hint}
        </MdsText>
      )}
      {error && (
        <MdsText typography={"detail"} className="text-status-error">
          {error}
        </MdsText>
      )}
    </div>
  );
}

/** Legend of the asterisk, under the title of a form with required fields */
export function RequiredLegend() {
  return (
    <MdsText variant={"info"} typography={"detail"}>
      I campi con <span className="text-status-error">*</span> sono obbligatori.
    </MdsText>
  );
}
