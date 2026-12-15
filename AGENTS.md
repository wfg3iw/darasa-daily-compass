<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All student data lives in one localStorage store (`src/lib/study/store.ts`); pages read it with `useApp()` and render a skeleton until `useHydrated()` is true. Why: the user wants no accounts or database, and saved data is unreadable during server render.
- Plan rules (scheduling, locking, stars, readiness, energy, badges) are pure functions in `src/lib/study/plan.ts`, tested in `src/test/plan.test.ts`. Why: keeps the rules testable without a browser.
- AI calls go through server functions in `src/lib/ai.functions.ts` using `@lovable.dev/ai-gateway`; they return `{ ok, data | error }` with an Arabic error message. Why: the key stays on the server and screens can show a retry.
- UI text is Arabic and layout is RTL: use logical classes (`ms-`, `me-`, `start-`, `end-`, `text-start`), never `ml-`/`mr-`/`left-`/`right-`.
