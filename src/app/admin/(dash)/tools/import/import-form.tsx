"use client";

import { useActionState } from "react";
import { importSite, type ImportResult } from "./actions";

export function ImportForm() {
  const [state, action, pending] = useActionState<ImportResult, FormData>(importSite, {});
  return (
    <>
      {state.error && <div className="notice notice-error"><p>{state.error}</p></div>}
      {state.ok && (
        <div className="notice notice-success">
          <p>
            All done.{" "}
            {Object.entries(state.counts ?? {}).length
              ? Object.entries(state.counts ?? {}).map(([k, n]) => `${n} ${k}`).join(", ") + " imported."
              : "Nothing in the file needed importing."}
          </p>
        </div>
      )}
      <form action={action}>
        <p>
          <label htmlFor="import">Choose a file from your computer:</label> (Maximum size: 4 MB)
        </p>
        <p><input type="file" id="import" name="import" accept="application/json,.json" required /></p>
        <p className="submit">
          <button type="submit" className="button button-primary" disabled={pending}>{pending ? "Importing…" : "Upload file and import"}</button>
        </p>
      </form>
    </>
  );
}
