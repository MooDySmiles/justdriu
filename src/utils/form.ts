import { inputText } from "@/utils/mds_input";
import { startTransition, useState, type FormEvent } from "react";

/**
 * Submits a form to a server action without the automatic reset of `<form action>`.
 *
 * After `<form action>` React resets the form: magma inputs keep showing their value
 * but submit it empty, so after a validation error the fields filled before looked
 * filled and came back as missing. Use with the action returned by `useActionState`.
 */
export function submitWithoutReset(action: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  };
}

type MdsChange = { detail: { value?: unknown } };

/**
 * Values of the magma inputs of a form, kept in React state.
 *
 * The magma React wrappers set `value` again at every render: with a fixed `value`
 * (a default, the user's profile) what the user typed was lost as soon as the form
 * re-rendered, e.g. to show a validation error.
 */
export function useFormValues<T extends Record<string, string>>(initial: T) {
  const [values, setValues] = useState(initial);
  const change = (name: keyof T) => (event: MdsChange) =>
    setValues((current) => ({ ...current, [name]: inputText(event) }));

  return {
    values,
    setValues,
    /** props of an MdsInput */
    input: (name: keyof T & string) => ({
      name,
      value: values[name],
      onMdsInputChange: change(name),
    }),
    /** props of an MdsInputSelect */
    select: (name: keyof T & string) => ({
      name,
      value: values[name],
      onMdsInputSelectChange: change(name),
    }),
  };
}
