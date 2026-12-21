# SIXM: registration now, downloads soon

## Goal
Give SIXM a cleaner, deliberately designed gaming identity without AI-generated pictures. Make account registration the main action while launcher downloads are temporarily unavailable. Preserve the existing sections, uploaded logo, lime accents, Discord destination, domain and account functionality. Do not publish.

## 1. Replace the opening design
- Use the uploaded reference for composition: an inset rectangular panel, generous margins, large left-aligned headline, short supporting text and a compact action row.
- Make the panel solid deep navy blue instead of lime, with white typography and lime accents.
- Place an oversized V-style brand symbol toward the lower right, cropped at the panel edges and only slightly lighter blue than the background. Reuse the existing VI brand mark rather than inventing a replacement logo.
- Keep the symbol decorative and behind the text; no photo, video, glow or animated background.
- Retain the main GTA VI multiplayer positioning, with concise supporting copy distinguishing account registration from future launcher access.
- Primary action: **Register now**. Secondary action: **Join Discord**. Show **Download soon** as an unavailable control with the note “Launcher downloads are temporarily unavailable.”
- On phones, stack the actions and scale the symbol so it never competes with readable text.

## 2. Disable downloads everywhere
The shared download control currently appears in the header, mobile menu, opening section, installation guide, closing section and signed-in account screen.

- Replace every active download link with a genuinely disabled **Download soon** button, not a link that still points to the ZIP.
- Remove nearby version/file-size messaging that implies visitors can download today.
- Preserve the existing download URL and release values for future reactivation; do not replace the file or invent a release date.
- Update the installation introduction and relevant FAQ/status wording so downloading and playing are not presented as actions visitors can take immediately. Preserve technical feature descriptions, but separate Alpha capabilities from current download availability.
- Keep the closing section’s “Be there from the start” message, changing its actions and supporting text to registration and Discord.

## 3. Make registration easy to find
The existing account route already supports `/account?mode=signup`.

- Link **Register now** directly to that registration form from the opening and closing sections and the phone menu.
- Keep **Sign in / Account** in the header and retain email/password registration, email confirmation, password recovery, session restoration and sign-out.
- For signed-in visitors, show **Your account** instead of asking them to register again.
- Explain that registering now creates a SIXM account; it does not unlock an available launcher download or guarantee immediate gameplay.
- No new account fields, characters, profiles, tables or sign-in providers.

## 4. Remove the AI imagery and visual clutter
Generated pictures are currently used in the opening background, Play/Host/Create sections, six game-mode tiles and the server-owner background.

- Remove all of those pictures and their active image references. Do not generate replacement pictures.
- Rework Play/Host/Create as compact numbered editorial blocks with strong headings, short descriptions and existing links.
- Rework game modes as a restrained text-led layout with clear development statuses, without cinematic image cards.
- Give Server Owners a solid dark background and clean divided content instead of a photographic backdrop.
- Keep the uploaded SIXM logo and browser icon unchanged.
- Keep the launcher feature section, but remove its glow and decorative grid. Retain its clearly labelled interface illustrations, which are drawn UI rather than generated photographs; never present them as real screenshots.
- Reduce repeated oversized slogans, decorative badges and unnecessary motion. Use direct wording and consistent spacing rather than generic promotional styling.
- Keep How It Works, Features, Server Owners, Roadmap and FAQ, including their navigation anchors.

## Technical details
- Keep changes in the existing landing sections and shared controls; centralize navy and lighter-symbol colors in the existing style tokens.
- Reuse the existing account provider and registration route. Do not change authentication settings or account storage for this redesign.
- Add a small regression test for unavailable downloads so no shared control can start a ZIP download.
- Remove unused generated-image imports. Do not delete CDN assets still referenced by earlier published versions.
- Preserve existing SEO information, Discord links, domain configuration and unrelated work.

## Verification and completion
- Check the latest build result and run the project tests.
- Check desktop and phone layouts: opening composition, readable symbol treatment, menus, registration navigation and signed-in account action.
- Verify there are no active download links or generated pictures anywhere on the visible site, including the account screen.
- Confirm all existing section links, Discord links and account routes remain reachable.
- Do not create accounts, send authentication emails or publish during verification.
- Report what changed, any unchecked real-email flows and any unrelated unpublished work.

## Acceptance criteria
Visitors see a dark-blue, typography-led opening with a lighter oversized brand symbol; can register now or join Discord; cannot download the launcher; and see no AI-generated pictures. Existing sections and shared accounts remain intact.
