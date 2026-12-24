"use client";

import { useState, useTransition } from "react";
import type { FormState } from "@/app/actions";

type Props = { action: () => Promise<FormState>; className?: string; children: React.ReactNode };

export function ActionButton({ action, className = "button quiet", children }: Props) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <>
      <button
        type="button"
        className={className}
        disabled={pending}
        onClick={() => startTransition(async () => setError((await action())?.error))}
      >
        {children}
      </button>
      {error && <p className="message error" role="alert">{error}</p>}
    </>
  );
}
