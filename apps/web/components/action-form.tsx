"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/lib/actions";

type Props = {
  action: (state: FormState, fd: FormData) => Promise<FormState>;
  dealId?: string;
  children: React.ReactNode;
  className?: string;

};

/** Formular für Server-Aktionen: zeigt Fehler und Bestätigung direkt beim Formular. */
export function ActionForm({ action, dealId, children, className = "stack" }: Props) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className={className}>
      {dealId && <input type="hidden" name="dealId" value={dealId} />}
      {state.error && (
        <p className="alert" role="alert">
          {state.error}
        </p>
      )}
      {state.done && (
        <p className="tone-secured" role="status" style={{ fontWeight: 600 }}>
          {state.done}
        </p>
      )}
      {children}
    </form>
  );
}

export function Submit({ children, variant }: { children: React.ReactNode; variant?: "quiet" | "danger" }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`btn${variant ? ` btn-${variant}` : ""}`}>
      {pending ? "Wird gespeichert" : children}
    </button>
  );
}
