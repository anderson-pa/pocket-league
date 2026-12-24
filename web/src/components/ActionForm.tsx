"use client";

import { useState, useTransition } from "react";
import type { FormState } from "@/app/actions";

type Props = {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  submit: string;
  savedMessage?: string;
  /** Empty the fields after saving, for adding several in a row. */
  resets?: boolean;
  className?: string;
  children: React.ReactNode;
};

/**
 * Submits by hand rather than through the form's `action`, because React
 * empties a form after its action runs, even when the server found a mistake.
 */
export function ActionForm({ action, submit, savedMessage, resets, className = "stack", children }: Props) {
  const [state, setState] = useState<FormState>({});
  const [pending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    startTransition(async () => {
      const next = await action({}, new FormData(form));
      if (next?.saved && resets) form.reset();
      setState(next ?? {});
    });
  }

  return (
    <form onSubmit={onSubmit} onChange={() => setState({})} className={className}>
      {children}
      <button className="button" disabled={pending}>{submit}</button>
      <p className={state.error ? "message error" : "message"} role="status">
        {state.error ?? (state.saved && savedMessage)}
      </p>
    </form>
  );
}
