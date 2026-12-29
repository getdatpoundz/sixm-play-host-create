# Discord-steg, profilmilstolpe och bonuslott

Det här är planen du redan har godkänt. Inga beslut är ändrade. Tre saker är förtydligade efter att jag har läst igenom utkastet:

- **Utkastet har egna data.** Ändringarna i hur lotter räknas når den riktiga sajten först när du godkänner utkastet, inte medan jag bygger.
- **Utkastets adress är inte godkänd för Discord.** Koden tillåter i dag bara joinsixm.com och huvudförhandsvisningen. Jag lägger till utkastets exakta adress.
- **Den gamla knappen Start new signup rules (Admin)** görs verkningslös även i databasen, så att den inte kan ta någons lott om den fortfarande syns på den publicerade sajten.

## Lottregler

| Konto | Lotter |
| --- | --- |
| Bekräftat konto utan Discord | 1 |
| Bekräftat konto + Discord och medlemskap i servern | 2 |
| Samma konto + 5 godkända inbjudningar | 7 |

- Högst en bonus per konto. Den pausas vid bortkoppling eller lämnad server och återställs vid återkomst.
- Ett tillfälligt Discord-fel tar inte bort en verifierad bonus.
- Ett Discord-konto kan bara vara kopplat till ett SIXM-konto.
- Sidan och dragningen använder samma uträkning.
- Admin får reglaget **Discord bonus ticket (Admin)**, på från start. När det är av visas inget löfte om +1 lott, men koppling och milstolpe fungerar.

**Risk du tar:** Discords [regler om plattformsmanipulation](https://discord.com/safety/platform-manipulation-policy-explainer) förbjuder att locka fram serveranslutningar och nämner "invite rewards". Det gäller även dagens inbjudningslotter. Fråga Discord före publicering.

## 1. Onboarding efter bekräftad mejl

En helsida på `/welcome`, aldrig en popup.

```text
 (1) How it works ---- (2) Join Discord ---- (3) You're in

 EMAIL CONFIRMED.       JOIN THE SIXM         YOU'RE CONNECTED.
 1 ticket               COMMUNITY.            Rätt lottantal
 Join Discord           Sex fördelar          Bekräftade resultat
 Invite friends         +1 BONUS TICKET       Inbjudningslänk
 Winners are drawn      [Connect & Join       [Go to my account]
 [Continue]              Discord]
                        Maybe later
```

- **Steg 1:** grundlotten och tre korta ikonrader. Texten säger att vinnare dras slumpmässigt, godkänns av SIXM och att en lott inte garanterar tillgång. Ett upptaget display name byts här.
- **Steg 2:** alla sex fördelar, belöningskortet och en stor Discord-blå knapp. Den som avbryter hos Discord kommer tillbaka hit och kan försöka igen eller hoppa över.
- **Steg 3:** visar bara det som är bekräftat. Den som hoppade över ser sin lott och kan koppla Discord senare.
- Stegmätare, tillbaka-knapp, en huvudknapp per steg och mjuka övergångar som respekterar avstängda animationer.
- Visas en gång för nya konton och fortsätter på samma steg. Befintliga konton avbryts aldrig.
- SIXM-symbolen används eftersom ingen maskot finns.

## 2. Discord med ett klick

- Medlemskap kontrolleras först. Den som redan är med hoppar över anslutningen; andra läggs till efter eget godkännande.
- Medlemskapet räknas först när serverns regler är accepterade.
- **SIXM Verified** ges efter verifiering och tas bort vid bortkoppling. Andra roller rörs aldrig, och rollen ger inte tillgång till spelet.
- En roll som inte kan delas ut direkt visas som väntande och försöks igen.
- Utan boten används dagens sätt: inbjudningslänk, koppla och kontrollera igen. Rollen visas då aldrig som upplåst.

## 3. Översikten på /account

```text
Dator                                          Mobil
+-------------------------------+-----------+  Profilmilstolpe
| COMPLETE YOUR PROFILE     50% | Ditt      |  Lotter
| [=====-----] (+1 TICKET)      | konto     |  Inbjudningar
+-------------------------------+ Namn      |  Betastatus
| YOUR TICKETS                7 | Bild      |  Ditt konto
| Signup / Profile / Referrals  | Discord   |
+-------------------------------+ Roll      |
| Inbjudan, Copy, Share         | Logga ut  |
+-------------------------------+-----------+
```

- 25 % konto, 50 % mejl, 75 % Discord, 100 % server. Nästa steg är framhävt, och delen fälls ihop vid 100 %.
- Lotterna delas upp i signup, profil, inbjudningar och total.
- Inbjudningar visar länk, godkända, väntande, milstolpar och intjänade lotter.
- Ett enda Discord-formulär och inga onödiga kort.
- Vald, godkänd, nekad och admin behåller egna lägen. Testarnedladdningen ändras inte, och `/tester` leder fortfarande hit.

## 4. Texter

Startsida, FAQ, signup, dragningsregler och bekräftelsemejl säger att Discord är frivilligt. Display name är fortsatt obligatoriskt vid signup.

## Det du behöver göra i Discord

Det här behövs först när resten är klart. Då öppnar jag ett säkert formulär. Skriv aldrig uppgifterna i chatten.

1. Skapa en bot i samma Discord-applikation och bjud in den med **Create Invite** och **Manage Roles**, inte Administrator.
2. Skapa rollen **SIXM Verified** utan behörigheter och lägg den under botens roll.
3. Fyll i botens token och rollens ID i formuläret.
4. Lägg till återkomstadressen för förhandsvisningen om du vill testa där. Du får den exakta adressen.

## Tester

- **Lotter och dragning:** 1, 2 och 7 lotter, bonus på och av, ingen dubblett, bortkoppling, återkomst, tillfälligt fel, upptaget Discord-konto och samma siffra på sidan som i dragningen.
- **Discord:** godkänt, avbrutet, redan medlem, ej accepterade regler, bannlyst, saknad behörighet, för många anrop och väntande roll.
- **Alla 18 lägen i din prompt** på dator och mobil, även med tangentbord och avstängda animationer.
- **Onboarding:** alla steg, överhoppat, avbrutet, fortsätta senare och att den bara visas en gång.
- Hela testsviten och ett produktionsbygge.

Databastesterna rullas tillbaka och webbläsartesterna använder simulerade svar. Inga riktiga testkonton, mejl eller dragningar skapas, och jag publicerar inte. En riktig Discord-koppling behöver du testa själv.

## Leverans och begränsningar

- Du får en sammanfattning enligt dina sex punkter.
- Gör ingen dragning mellan att du godkänner utkastet och publicerar den nya sidan. Den gamla sidan visar då lotter utan bonus.
- Att någon lämnar servern upptäcks vid nästa kontroll, inte direkt.
- De som redan har kopplat Discord men inte är med i servern måste godkänna en gång till eller gå med via länken.
- Den automatiska kontrollen varje timme kan behöva slås på efter publicering. Jag säger i så fall exakt vad som ska göras.

## Tekniska detaljer

- **Uträkning:** en gemensam vy i `sixm_private` ger bas, bonus och inbjudningar till `beta_pool`, dragningen, `beta_draw_overview` och en ny lottfunktion. `beta_tickets()` behåller fält och svar utan bonus, eftersom den publicerade sidan avvisar andra totaler. Discord-kravet tas ur poolen. `beta_checks_due` tar med bonusinnehavare när bonusen är på. Historiska dragningar, vinnare och inbjudningar rörs inte.
- **Bonusreglage:** privat singletonrad, ändras bara genom en adminkontrollerad `service_role`-funktion och loggas i `admin_actions`. Ersätter `SignupRules.tsx`. `beta_signup_rules_start` slutar ändra något.
- **Onboarding:** en rad per konto för steg, överhoppat och klart, bara för konton skapade efter införandet. Bekräftelselänken går till `/welcome`; tillåtlistan för adresser kontrolleras. `/welcome` läggs till i `discordReturn`, `takenState` och villkoret på `discord_oauth_states.return_path`.
- **OAuth:** nya godkännanden begär `identify guilds.members.read guilds.join`. Förnyelse accepterar fortsatt de gamla behörigheterna så att befintliga kopplingar inte bryts.
- **Anslutning:** `PUT /guilds/{guild}/members/{user}` utan `roles`. `pending` räknas inte som medlem. 403, 429, bannlysning och saknad behörighet hanteras var för sig.
- **Roller:** önskat och bekräftat läge lagras privat och överlever bortkoppling. Servern rör bara den konfigurerade rollen och vägrar den om den har egna behörigheter.
- **Timjobb:** skyddad serveradress med befintlig `LOVABLE_CRON_SECRET`, för väntande rolländringar och en liten grupp äldre medlemskap.
- **Hemligheter:** `DISCORD_BOT_TOKEN` och `DISCORD_VERIFIED_ROLE_ID`, endast på servern.
- **Tester och minne:** `beta_draw_selftest.sql` och `discord_beta_selftest.sql` utökas, liksom apptesterna. `roadmap.md`, `AGENTS.md` och projektminnet uppdateras, och de ersatta besluten om obligatoriskt Discord tas bort.
