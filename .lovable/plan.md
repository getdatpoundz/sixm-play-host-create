# Samla konto och beta på /account (Exempel A)

Allt som i dag ligger uppdelat på `/account` och `/tester` samlas på `/account` i en ren tvåkolumnslayout. Besökare och äldre länkar som går till `/tester` skickas vidare till `/account`.

## Layout på `/account` (inloggad)

```text
Dator (bred tvåkolumnsvy)                      Mobil (staplad, Beta först)
+----------------------------+--------------+  +----------------------+
| SIXM BETA                  | YOUR ACCOUNT |  | SIXM BETA            |
| Status + lotter            | [Avatar] Namn|  | Status + lotter      |
|  [ 4 ] tickets in the draw | mail@...     |  | Milestone-mätare     |
|  1 signup + 3 invites      |              |  | Inbjudningslänk      |
|                            | Display name |  +----------------------+
|  Milestones                | [____] [Save]|  | YOUR ACCOUNT         |
|  [=======>-------] 3 / 5   | Photo [Upd]  |  | Profilbild & namn    |
|   1   3   5  10  25  50    |              |  | Discord-koppling     |
|                            | Discord  [✓] |  | Admin (om admin)     |
|  Your invite link          | Admin (Admin)|  | Logga ut             |
|  [joinsixm.com/...] [Copy] | [ Sign out ] |  +----------------------+
|  Not counted yet (om finns)|              |
|  ▸ How the draw works      |              |
+----------------------------+--------------+
```

- **Utloggad på `/account`:** Samma centrerade ruta som i dag för **Sign in**, **Create account** och **Forgot password**.
- **Vänster kort — Beta, lotter och milestones:**
  - Visar alltid det viktigaste för kontots aktuella läge:
    - *Inte klar med signup:* de tre stegen (e-post klar → visningsnamn → gå med i och koppla Discord).
    - *Med i dragningen / utvald:* stort lottantal, tydlig uppdelning (1 för signup + antal från inbjudningar), **visuell milestone-mätare** med framstegslinje och delmål (`1 · 3 · 5 · 10 · 25 · 50`), personlig inbjudningslänk med **Copy link** / **Share**, eventuella väntande inbjudningar och utfällbar **How the draw works**.
    - *Godkänd testare eller admin:* nedladdning av Windows-bygget och fildetaljer direkt i beta-kortet.
    - *Inte godkänd (revoked):* tydligt statusbesked.
- **Höger kort — Konto:**
  - Profilbild, visningsnamn och e-postadress med redigering av namn och profilbild.
  - Discord-koppling (visas bara på ett ställe i taget: när ett nytt konto har Discord-steget öppet till vänster upprepas inte samma formulär i högerkortet).
  - För äldre konton som redan har sin lott men saknar namn eller Discord visas bara en kort påminnelse, eftersom fälten redan finns bredvid i kontokortet.
  - Länk till **Site management (Admin)** för admins samt **Sign out**.

## Länkar, meny och `/tester`

- `/tester` skickar direkt vidare till `/account` (och behåller eventuella Discord-svar i adressen så pågående kopplingar och äldre mejllänkar fortsätter fungera).
- Kontomenyn i sidhuvudet slår ihop **My beta access** och **Account settings** till ett enda val mot `/account`.
- Knappar och länkar på startsidan och i sidfoten pekar direkt på `/account` i stället för `/tester`.
- Nya bekräftelsemejl skickar användaren direkt tillbaka till `/account`.

## Tekniska detaljer

- **Skal och sidor:**
  - `src/components/account/AccountShell.tsx`: stödjer en bredare vy (`max-w-5xl`, utan omslutande enkelkort) för inloggat läge och behåller den centrerade `max-w-xl`-rutan för utloggat läge och `/reset-password`.
  - `src/routes/account.tsx`: renderar det nya tvåkolumnsrutnätet (`lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]`) med `TesterPanel` till vänster och `AccountPanel` till höger när användaren är inloggad.
  - `src/routes/tester.tsx`: omdirigerar till `/account` med `replace` (bevarar `?discord=...` vid behov).
- **Komponenter:**
  - `src/components/tester/BetaTickets.tsx`: lägger till visuell milestone-mätare (`progress`-bar + markörer för `REFERRAL_MILESTONES` från `src/lib/tester.ts`) ovanför/vid milestone-texten.
  - `src/components/tester/TesterPanel.tsx` och `src/components/account/AccountPanel.tsx`: delar beta-tillståndet (`useBetaState`), tar bort den gamla `/tester`-raden i `AccountPanel`, och undviker dubbla Discord-formulär när `SignupSteps` visar Discord-steget.
  - `src/components/tester/SignupSteps.tsx`: använder `returnPath="/account"` i `DiscordConnection`.
- **Navigering & länkar:**
  - Uppdaterar `src/components/account/AccountLink.tsx`, `src/components/landing/Buttons.tsx`, `src/components/landing/AudiencePaths.tsx`, `src/components/landing/SiteFooter.tsx`, `src/lib/account.ts` (`CONFIRMATION_PATH = "/account"`), `src/components/account/AuthProvider.tsx` och `src/components/account/useBetaReturn.ts`.
  - Behåller `"/tester"` i `src/lib/discord.ts` / `src/lib/discord.server.ts` tills eventuella pågående OAuth-flöden gått ut.
- **Verifiering:**
  - Uppdaterar berörda tester (`beta-signup`, `beta-draw`, `landing`, `download-availability`, `app-routing`) och kör hela testsviten.
  - Verifierar nya `/account` och `/tester`-omdirigeringen i webbläsaren på dator och mobil samt kör klart databastestet `beta_draw_selftest.sql`.