"use client";

import { useActionState } from "react";
import { saveSettingsForm } from "@/app/admin/(dash)/settings/actions";

/** Wraps a Settings screen: posts to saveSettings and shows "Settings saved." */
export function SettingsForm({ children }: { children: React.ReactNode }) {
  const [state, action, pending] = useActionState(saveSettingsForm, {});
  return (
    <form action={action}>
      {state.ok && (
        <div className="notice notice-success">
          <p>
            <strong>Settings saved.</strong>
          </p>
        </div>
      )}
      {children}
      <p className="submit">
        <button className="button button-primary" disabled={pending}>
          {pending ? "Saving…" : "Save Changes"}
        </button>
      </p>
    </form>
  );
}
