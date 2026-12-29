# Discord-steg, profilmilstolpe och bonuslott

Din prompt gäller. Den ersätter det tidigare beslutet att Discord krävs för grundlotten.

## Lottregler

| Konto | Lotter |
| --- | --- |
| Bekräftat konto utan Discord | 1 |
| Bekräftat konto + Discord och medlemskap i servern | 2 |
| Samma konto + 5 godkända inbjudningar | 7 |

- Högst en bonus per konto. Den pausas om man kopplar bort Discord eller lämnar servern och återställs om man kommer tillbaka.
- Ett tillfälligt fel hos Discord tar inte bort en bonus som redan är verifierad.
- Ett Discord-konto kan bara vara kopplat till ett SIXM-konto.
- Lottsiffran på sidan och själva dragningen använder samma uträkning.
- Knappen **Start new signup rules (Admin)** tas bort. Den har aldrig använts.

**Läget nu:** 213 konton är med i dragningen med totalt 218 lotter. 91 av dem är redan verifierade i Discord och får bonusen automatiskt när den slås på. Ingen dragning har gjorts.

## Bonusen är avstängd från start

- Ny reglering i admin: **Discord bonus ticket (Admin)**, avstängd från början.
- När den är avstängd visas inget löfte om +1 lott. Profilmilstolpen och Discord-kopplingen fungerar ändå.
- **Min bedömning: slå inte på den utan klartecken från Discord.** Deras [regler om plattformsmanipulation](https://discord.com/safety/platform-manipulation-policy-explainer) förbjuder att locka fram serveranslutningar och nämner "invite rewards" som exempel. En extra lott för att gå med i servern ligger mycket nära det och kan i värsta fall drabba er server eller app.
- Samma risk gäller dagens inbjudningslotter, eftersom vännen måste gå med i Discord för att räknas. Jag ändrar inte den regeln, men ta med den när du kontrollerar.

## Vad som byggs

### 1. Steg 2 av 2 efter bekräftad mejl
- Helsida med **JOIN THE SIXM COMMUNITY.**, dina sex fördelar, belöningskort, stor Discord-blå knapp **Connect & Join Discord** och **Maybe later**.
- Visas en gång för nya konton. Befintliga konton avbryts aldrig.
- Avbryter man hos Discord kommer man tillbaka hit och kan försöka igen eller hoppa över.
- Efter lyckad koppling visas **YOU'RE CONNECTED.** med bara det som faktiskt är bekräftat. Sedan går man vidare till översikten.
- Det finns ingen maskot i projektet, så jag använder SIXM-symbolen. Skicka gärna maskoten om du har den.

### 2. Discord med ett klick
- Användaren godkänner koppling och serveranslutning hos Discord och läggs sedan till i servern. Redan medlem: anslutningen hoppas över.
- Har servern regler att godkänna räknas medlemskapet först när de är accepterade.
- Rollen **SIXM Verified** ges efter verifiering och tas bort vid bortkoppling. Andra roller rörs aldrig, och rollen ger inte tillgång till spelbygget.
- Om rollen inte kan delas ut direkt visas den som väntande och försöks igen automatiskt.

### 3. Översikten
Den ligger kvar på **/account**, som du valde tidigare i dag. **/tester** leder dit, så länkarna i din prompt fungerar.

```text
Dator                                          Mobil
+-------------------------------+-----------+  Profilmilstolpe
| COMPLETE YOUR PROFILE     50% | Ditt      |  Lotter
| [=====-----] (+1 TICKET)      | konto     |  Inbjudningar
| v Konto  v Mejl  o Discord    | Namn      |  Betastatus
| o Server  [Connect & Join]    | Bild      |  Ditt konto
+-------------------------------+ Discord   |
| YOUR TICKETS                7 | Roll      |
| Signup +1 Profile +1 Invites 5| Logga ut  |
+-------------------------------+           |
| Inbjudningslänk, milstolpar   |           |
+-------------------------------+-----------+
```

- 25 % konto, 50 % mejl, 75 % Discord, 100 % server. Bara nästa steg är framhävt.
- Vid 100 % fälls delen ihop till en kompakt rad som går att öppna.
- Lotterna delas upp i signup, profil och inbjudningar.
- Inbjudningar visar länk, Copy, Share, godkända, väntande, milstolpar och intjänade lotter.
- Vald i dragningen, godkänd, nekad och admin behåller egna tydliga lägen. Nedladdningen för godkända testare ändras inte.

### 4. Texter
Startsida, FAQ, signup och bekräftelsemejl ändras så att de säger att Discord är frivilligt. Display name är fortsatt obligatoriskt vid signup.

## Det du behöver göra i Discord

Fyra Discord-uppgifter finns redan. Det här saknas:

1. Skapa en bot i samma Discord-applikation och lägg till den i SIXM-servern med **Create Invite** och **Manage Roles**. Inte Administrator.
2. Skapa rollen **SIXM Verified** utan några behörigheter och placera den under botens egen roll.
3. Ge mig botens token och rollens ID genom det säkra formulär jag öppnar när bygget når dit. Skriv dem aldrig i chatten.
4. Lägg till förhandsvisningens återkomstadress i Discord om du vill testa före publicering. Jag ger dig den exakta adressen.

Jag bygger och testar allt annat utan detta. Tills det är klart används dagens sätt: gå med via länk, koppla och kontrollera igen. Ingen roll visas då som upplåst.

## Tester

- **Lotter och dragning:** 1, 2 och 7 lotter, bonus av och på, ingen dubbel bonus, bortkoppling, lämna och komma tillbaka, tillfälligt Discord-fel, upptaget Discord-konto samt att dragningen använder rätt antal. Körs med påhittade konton som rullas tillbaka.
- **Discord:** godkänt, avbrutet, redan medlem, ej accepterade regler, bannlyst, saknad behörighet, väntande roll och försök igen.
- **Alla 18 lägen i din prompt** på dator och mobil, även med avstängda animationer och bara tangentbord.
- Hela den befintliga testsviten och ett produktionsbygge.
- Inga riktiga testkonton, mejl eller dragningar. En riktig Discord-koppling från början till slut behöver du testa själv.

## Ordning och leverans

1. Jag arbetar i ett separat utkast.
2. Databasen delas med den publicerade hemsidan. Därför läggs bara ändringar till som den nuvarande sidan klarar, med bonusen avstängd.
3. Du får skärmbilder och en sammanfattning enligt dina sex punkter.
4. Du publicerar. Slå på bonusen först efter publicering, eftersom den gamla sidan inte kan visa den nya lotten.

## Begränsningar

- Att någon lämnar servern upptäcks vid nästa kontroll, inte direkt. Äldre medlemskap kontrolleras löpande och alltid före en dragning.
- De som redan har kopplat Discord men inte är med i servern behöver godkänna en gång till för att läggas till automatiskt, eller gå med via länken.

## Tekniska detaljer

- **Uträkning:** en gemensam vy i `sixm_private` ger bas, bonus och inbjudningar. `beta_pool`, `beta_tickets()` och `beta_draw_overview` läser den. `beta_entry` slutar styra grundlotten. `beta_checks_due` tar med bonusinnehavare när bonusen är på. Historiska dragningar och vinnare rörs inte.
- **Bonusreglage:** privat inställningsrad, ändras bara via en adminkontrollerad `service_role`-funktion och loggas i `admin_actions`.
- **Onboarding:** ny sida `/welcome` och en rad per konto för visad/överhoppad. Bekräftelselänken går dit; inloggning på en annan enhet fångas en gång för konton skapade efter införandet. Återkomstadressens tillåtlista kontrolleras.
- **OAuth:** `guilds.join` läggs till i nya godkännanden. Förnyelse av gamla tokens måste fortsätta acceptera de gamla behörigheterna, annars förlorar de 117 befintliga kopplingarna sin kontroll. `/welcome` läggs till som fast återkomstsida i kod och databasvillkor.
- **Anslutning:** medlemskap kontrolleras först, därefter läggs användaren till utan roll så att serverns regelgodkännande inte kringgås. Rollen sätts efter verifiering.
- **Roller:** önskat och bekräftat läge sparas så att bortkoppling kan försökas igen efter att kopplingen tagits bort. Servern vägrar en roll som har egna behörigheter. Ett skyddat timjobb försöker väntande rolländringar igen och kontrollerar en liten grupp äldre medlemskap.
- **Hemligheter:** `DISCORD_BOT_TOKEN` och `DISCORD_VERIFIED_ROLE_ID`, endast på servern.
- **Kod:** befintliga delar i `components/tester`, `components/account`, `lib/tester*` och `lib/discord*` byggs vidare. `SignupRules.tsx` ersätts av bonusreglaget. `beta_draw_selftest.sql` och `discord_beta_selftest.sql` utökas.
