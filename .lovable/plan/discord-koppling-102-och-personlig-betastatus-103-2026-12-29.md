# Discord-koppling (#102) och personlig betastatus (#103)

## Mål
Discord-kopplingen ska klara alla vanliga fall utan att någon förlorar eller får en lott för mycket. `/account` ska visa tydligt var man står: med i dragningen är inte samma sak som att ha fått tillgång.

## Beslut
- Nya konton behöver bekräftad mejl, display name och medlemskap i SIXM:s Discord för sin grundlott. Punkten "Keep the base draw entry available without Discord" i #102 stryks.
- Konton som skapades innan reglerna startar behåller sin lott. Reglerna startas fortfarande av dig med **Start new signup rules (Admin)**, inte av mig.
- Allt visas på `/account`. `/tester` leder dit.

## 1. Discord-koppling (#102)
1. **Skydda den riktiga kopplingen.** När någon försöker koppla ett Discord-konto som redan används nekas försöket, men i dag avslutar vår städning då även den första personens koppling. Det slutar vi med.
2. **Upptäck avslutade kopplingar.** Om någon tar bort SIXM inne i Discord ska nästa kontroll märka det och be personen koppla igen. Ett tillfälligt fel hos Discord tar fortfarande inte bort någon lott.
3. **Koppla bort i alla lägen.** **Disconnect** visas även för den som har kopplat men inte är med i servern. Innan bortkoppling står det vad som händer med lotten.
4. **Egna besked.** Avbruten koppling, tekniskt fel, redan använt Discord-konto och lyckad koppling får var sin text.
5. **Ingen dubbel lott.** Ett Discord-konto räknas för högst ett SIXM-konto åt gången. Att lämna, gå med igen eller koppla om återställer samma lott och lägger aldrig till en extra.

## 2. Personlig status (#103)
Överst i betakortet, samma plats i alla lägen:

```text
SIXM beta
┌──────────────────────────────────────┐
│ You're in the draw                   │
│ Not access yet. Winners are picked   │
│ at random and approved by the team.  │
├──────────────────────────────────────┤
│ Email      Confirmed                 │
│ Discord    In the SIXM server        │
│ Access     Not granted               │
├──────────────────────────────────────┤
│ 4 tickets = 1 signup + 3 invites     │
│ Your invite link        [Copy link]  │
│ Milestones                           │
└──────────────────────────────────────┘
```

| Läge | Vad man ser |
|---|---|
| Utloggad | De tre stegen, **Create an account** och **Sign in** |
| Mejl ej bekräftad | "Check your email" med **Resend confirmation email** |
| Signup ej klar | Status, nästa steg, 0 lotter och personlig länk med "Your tickets count once your signup is complete" |
| Med i dragningen | Status, lotter, länk och räknade inbjudningar |
| Utvald | "Selected, waiting for approval", fortfarande **Not granted** |
| Godkänd | **Access granted** och nedladdningen |
| Ej godkänd | Kort besked, ingen nedladdning |

Discord visar ett av tre lägen: **Not connected**, **Connected, not in the server** eller **In the SIXM server**. Åtgärderna finns bara på ett ställe, så sidan inte blir rörig igen. Äldre konton utan Discord ser att lotten är säker.

## 3. Tester
- **Discord-svar, simulerade:** gå med, verifiera, avbryt, koppla bort, lämna och gå med igen, redan använt konto, avslutad koppling och tillfälligt fel.
- **Databasen:** varje steg ovan ger rätt antal lotter för både ny medlem och inbjudare, även vid upprepade försök. Bara påhittade konton, och allt rullas tillbaka.
- **Webbläsaren:** samtliga lägen i tabellen på mobil (390 px) och dator (1280 px), plus återkommande användare och tillbakaväg från Discord. Kontosvaren är simulerade.
- **Hela den befintliga testsviten** körs till sist.

**Din kontroll med riktigt konto:** jag skapar inga testkonton och kan inte logga in på Discord åt dig. Efter bygget testar du: koppla → avbryt → koppla → lämna servern → **Check again** → gå med igen → **Check again** → **Disconnect**. Jag säger tydligt till att den delen återstår.

## Ingår inte
- Launcher, Core eller serverkrav
- Start av de nya reglerna, dragning eller publicering
- Avbockning i GitHub, eftersom projektet inte är kopplat dit

## Tekniska detaljer
- `src/lib/discord.server.ts`: ta bort `revoke` när `discord_link_save` ger `already_linked`. Discords dokumentation säger att en återkallad token avslutar alla tokens i samma auktorisering. Övriga misslyckade sparningar återkallar bara om inget annat konto har samma Discord-id.
- `checkLink`: vid 401 görs en tokenförnyelse; `invalid_grant` ger `member=false` och ett eget "connect again"-svar. 429, 5xx och timeout skriver inget.
- `DiscordConnection.tsx`: separata utfall, `connected` tillåts i `/account`-sökparametern och följer med från `/tester`, Disconnect även när `linked && !member`.
- Ny `BetaStatus` i `src/components/tester/`, som används av `TesterPanel`. `SignupSteps` fortsätter visa nästa åtgärd. Discord-läget läses från samma `["discord", userId]`-query som kontokortet.
- Tester i `discord.test.ts`, `beta-signup.test.tsx`, `beta-draw.test.tsx`, `discord_beta_selftest.sql` och `beta_draw_selftest.sql`. Ingen ändring av databasens struktur väntas: `discord_links` har redan unikt Discord-id och krediter räknas fram, de sparas inte.

## Valfri idé
En person kan koppla bort sitt Discord-konto och sedan använda det på ett annat SIXM-konto. Det räknas aldrig på två konton samtidigt, men ett äldre konto behåller sin grundlott. En spärr skulle kräva att vi minns tidigare kopplade Discord-konton även efter bortkoppling. Det ingår inte om du inte vill ha det.
