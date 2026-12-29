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

**Läget nu:** 213 konton är med i dragningen med totalt 218 lotter. 91 av dem är redan verifierade i Discord och får bonusen automatiskt från start. Ingen dragning har gjorts.

## Bonusen är på från start

- Ny reglering i admin: **Discord bonus ticket (Admin)**, på från början. Du kan stänga av den när du vill utan att Discord-kopplingen påverkas.
- Om du stänger av den visas inget löfte om +1 lott. Profilmilstolpen och Discord-kopplingen fungerar ändå.
- **Risk du tar:** Discords [regler om plattformsmanipulation](https://discord.com/safety/platform-manipulation-policy-explainer) förbjuder att locka fram serveranslutningar och nämner "invite rewards" som exempel. En extra lott för att gå med i servern ligger mycket nära det och kan i värsta fall drabba er server eller app. Jag rekommenderar att du frågar Discord före publicering. Din prompt ville ha bonusen avstängd tills dess, men ditt senaste besked gäller.
- Samma risk gäller dagens inbjudningslotter, eftersom vännen måste gå med i Discord för att räknas. Jag ändrar inte den regeln, men ta med den när du kontrollerar.

## Vad som byggs

### 1. Onboarding efter bekräftad mejl
En lugn helsida med tre korta steg i stället för att Discord-sidan dyker upp direkt. Användaren ser först vad som är klart och hur allt hänger ihop.

```text
 (1) How it works ---- (2) Join Discord ---- (3) You're in

 Steg 1                 Steg 2                Steg 3
 EMAIL CONFIRMED.       JOIN THE SIXM         YOU'RE IN THE DRAW.
 You have 1 ticket.     COMMUNITY.            2 tickets
                        +1 BONUS TICKET
 1 Join Discord         Dina sex fördelar     v Discord connected
 2 Invite friends                             v Verified role
 3 Winners are drawn                          Din inbjudningslänk
 [Continue]             [Connect & Join       [Go to my account]
                         Discord]
                        Maybe later
```

- **Steg 1, How it works:** bekräftar mejlen och grundlotten, och visar resten av flödet med tre ikoner och en kort rad var: gå med i Discord för +1 lott, bjud in vänner för fler, vinnare dras slumpmässigt och godkänns av SIXM. En lott garanterar inte tillgång.
- **Steg 2, Join Discord:** rubriken **JOIN THE SIXM COMMUNITY.**, fördelarna i kompakt form, bonuslotten och en stor Discord-blå knapp. **Maybe later** går vidare till steg 3.
- **Steg 3, You're in:** visar rätt antal lotter och bara det som faktiskt är bekräftat. Efter lyckad koppling visas **YOU'RE CONNECTED.** kort först. Den som hoppade över ser 1 lott och kan koppla Discord senare. Inbjudningslänken finns redo att kopiera.
- En huvudknapp per steg, tydlig stegmätare, tillbaka-knapp och mjuka övergångar. På mobil är knappen alltid lätt att nå.
- Visas en gång för nya konton. Den som lämnar mitt i fortsätter på samma steg. Befintliga konton avbryts aldrig.
- Är valt display name upptaget väljs ett nytt i steg 1.
- Avbryter man hos Discord kommer man tillbaka till steg 2 och kan försöka igen eller hoppa över.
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
- **Onboarding:** alla tre stegen, överhoppat, avbrutet, fortsätta senare, annan enhet och att den bara visas en gång.
- Hela den befintliga testsviten och ett produktionsbygge.
- Inga riktiga testkonton, mejl eller dragningar. En riktig Discord-koppling från början till slut behöver du testa själv.

## Ordning och leverans

1. Jag arbetar i ett separat utkast.
2. Databasen delas med den publicerade hemsidan. Därför läggs bara ändringar till som den nuvarande sidan klarar. Bonusen räknas från att databasändringen läggs in.
3. Du får skärmbilder och en sammanfattning enligt dina sex punkter.
4. Du publicerar. Fram till dess visar den gamla sidan lotterna utan bonus, så gör ingen dragning innan dess.

## Begränsningar

- Att någon lämnar servern upptäcks vid nästa kontroll, inte direkt. Äldre medlemskap kontrolleras löpande och alltid före en dragning.
- De som redan har kopplat Discord men inte är med i servern behöver godkänna en gång till för att läggas till automatiskt, eller gå med via länken.

## Tekniska detaljer

- **Uträkning:** en gemensam vy i `sixm_private` ger bas, bonus och inbjudningar. `beta_pool`, `beta_draw_overview` och en ny lottfunktion för den nya sidan läser den. `beta_tickets()` behåller sitt nuvarande svar tills den nya versionen är publicerad, eftersom den gamla sidan avvisar en total med bonus. `beta_entry` slutar styra grundlotten. `beta_checks_due` tar med bonusinnehavare när bonusen är på. Historiska dragningar och vinnare rörs inte.
- **Bonusreglage:** privat inställningsrad med standardvärdet på, ändras bara via en adminkontrollerad `service_role`-funktion och loggas i `admin_actions`.
- **Onboarding:** ny sida `/welcome` och en rad per konto för aktuellt steg, överhoppat och klart. Bekräftelselänken går dit; inloggning på en annan enhet fångas en gång för konton skapade efter införandet. Återkomstadressens tillåtlista kontrolleras.
- **OAuth:** `guilds.join` läggs till i nya godkännanden. Förnyelse av gamla tokens måste fortsätta acceptera de gamla behörigheterna, annars förlorar de 117 befintliga kopplingarna sin kontroll. `/welcome` läggs till som fast återkomstsida i kod och databasvillkor.
- **Anslutning:** medlemskap kontrolleras först, därefter läggs användaren till utan roll så att serverns regelgodkännande inte kringgås. Rollen sätts efter verifiering.
- **Roller:** önskat och bekräftat läge sparas så att bortkoppling kan försökas igen efter att kopplingen tagits bort. Servern vägrar en roll som har egna behörigheter. Ett skyddat timjobb försöker väntande rolländringar igen och kontrollerar en liten grupp äldre medlemskap.
- **Hemligheter:** `DISCORD_BOT_TOKEN` och `DISCORD_VERIFIED_ROLE_ID`, endast på servern.
- **Kod:** befintliga delar i `components/tester`, `components/account`, `lib/tester*` och `lib/discord*` byggs vidare. `SignupRules.tsx` ersätts av bonusreglaget. `beta_draw_selftest.sql` och `discord_beta_selftest.sql` utökas.
