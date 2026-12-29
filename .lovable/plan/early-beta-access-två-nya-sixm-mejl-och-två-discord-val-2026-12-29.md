# Early beta access, två nya SIXM-mejl och två Discord-val

Syftet är att tydliggöra överallt på hemsidan där lotterna och dragningen nämns att **lotterna bara gäller tidig betaåtkomst (early beta access)** och att **alla kommer att få tillgång till betan framöver** när den öppnar bredare. Lottreglerna och sidornas utseende ändras inte. Dessutom får **verifieringsmejlet** ny design med snigeln, och ett nytt **välkomstmejl** skickas när mejladressen är bekräftad. **Connect Discord** och **Join Discord** blir två separata val igen. Alla texter för besökare är på engelska.

## Var texten förtydligas

### 1. Startsidan
- **Öppningssektionen:** Länken under knapparna förtydligas till *"How the early beta draw works"*.
- **Stegsektionen ("How to enter the beta"):**
  - Ingressen klargör att dragningen gäller tidig betaåtkomst och att alla får tillgång till betan senare: *"The draw is for early beta access — everyone will get access to the beta later on. Early spots are limited, so signing up doesn’t guarantee an early spot."*
  - Steg 2 nämner *"one ticket in the early beta draw"*.
- **Vanliga frågor (FAQ) och avslutningsblocket:**
  - Frågan om dragningen uppdateras till att direkt förklara att lotterna gäller tidig betaåtkomst och att betan öppnar för alla längre fram (med bibehållen regel om att en lott inte garanterar en tidig plats och att teamet godkänner urvalet).
  - Avslutningsblocket längre ner förtydligas till *"Enter the early beta draw"* med en kort rad om att alla får tillgång till betan senare.

### 2. Registrering och inloggning
- **Registreringssidan (`/account?mode=signup`):**
  - Ingressen klargör: *"Create your account to enter the early beta draw. Everyone will get access to the beta later on; a ticket does not guarantee an early spot."*
  - Raden under knappen *"Create account"* samt notisen för inbjudna vänner förtydligar att lotten gäller *early beta access* och att alla får tillgång till betan framöver.

### 3. Välkomststegen efter mejlbekräftelse (`/welcome`)
- **Steg 1 ("How it works"):**
  - Lottantalet säger *"You have X ticket(s) in the early beta draw."*
  - Raden *"Winners are drawn"* förklarar att dragningen gäller tidig betaåtkomst och att alla får tillgång till betan senare, medan en lott aldrig garanterar en tidig plats.
- **Steg 2 ("Join Discord"):**
  - Bonuskortet (när Discord-bonusen är påslagen) nämner *"one more ticket in the early beta draw"*. Knapparna beskrivs under "Connect Discord och Join Discord".

### 4. Konto- och betaöversikten (`/account` inloggad)
- **Dina lotter:** En kort underrubrik under *"Your tickets"* som direkt säger *"For early beta access — everyone gets beta access later."*
- **Statusblocket ("You're in the draw"):** Förtydligar att lotterna gäller tidig betaåtkomst, att vinnare dras slumpvis och godkänns av SIXM, och att alla kommer få tillgång till betan framöver.
- **Regellistan ("How the draw works"):** Får en inledande punkt som slår fast att dragningen gäller tidig betaåtkomst och att betan öppnar för alla senare.
- **Delningstexten för inbjudningslänken:** Uppdateras till *"early beta draw"*.

### 5. Sidbeskrivningar
- Där *"beta draw"* nämns i sidtitlar och beskrivningar för sökresultat och delningar ändras det till *"early beta draw"*.

## Connect Discord och Join Discord

I dag finns bara knappen **Join Discord**, som både går med i servern och kopplar kontot. Den passar inte den som redan är medlem i servern när hen registrerar sig. Därför visas två val, både i välkomststegen och på `/account`:

```text
  Already in the SIXM server?
  [ Connect Discord ]      Vi kontrollerar medlemskapet direkt

  New to the server?
  [ Join Discord ]         Går med och kopplar kontot i ett steg

  Maybe later              (bara i välkomststegen)
```

| Läge | Vad som händer |
|---|---|
| Redan medlem, väljer **Connect Discord** | Kontot kopplas, medlemskapet bekräftas och eventuell bonuslott räknas direkt. Ingen ny anslutning behövs. |
| Inte medlem, väljer **Connect Discord** | Kontot kopplas men ingen läggs till i servern. **Join Discord** visas som nästa steg. |
| Inte medlem, väljer **Join Discord** | Medlemmen läggs till i servern och kontot kopplas i samma steg. |
| Redan medlem, väljer **Join Discord** | Fungerar ändå: kontot kopplas och medlemskapet bekräftas. |
| Har inte godkänt serverns regler | Besked om att godkänna dem i Discord och sedan välja **Check again**. |

- Välkomststeg 2 heter *"Discord"* i stegmätaren. Rubriken *"Join the SIXM community."* och fördelarna är kvar.
- Bonustexten gäller båda valen: *"Connect Discord and be in the SIXM server for one more ticket in the early beta draw."* Den visas bara när bonusen är på.
- **Maybe later** fungerar som i dag: medlemmen går vidare till sista steget och behåller sin grundlott, är med i dragningen och kan bjuda in vänner. Bara bonuslotten och rollen SIXM Verified uteblir. Välkomststegen visas inte igen, men båda Discord-valen finns kvar på `/account` under *"Complete your profile"*. Bonuslotten räknas när medlemskapet är bekräftat och gäller dragningar därefter.
- **Change Discord account** och **Disconnect** fungerar som i dag. Discord är fortfarande frivilligt och ger högst en bonuslott.
- På startsidan är **Join Discord** fortfarande en vanlig inbjudningslänk.

## De två mejlen

Båda följer din bild: SIXM-loggan och joinsixm.com överst, snigeln till höger om rubriken, mörk grafit, limegrön knapp i full bredd och kort text. På mobil anpassas snigeln och rubriken till skärmens bredd.

```text
+--------------------------------+   +--------------------------------+
| SIXM              joinsixm.com |   | SIXM              joinsixm.com |
+--------------------------------+   +--------------------------------+
| / Account setup                |   | / Email verified               |
| Verify               [snigel]  |   | Welcome              [snigel]  |
| your email                     |   | to SIXM                        |
+--------------------------------+   +--------------------------------+
| Confirm alex@example.com to    |   | You're in the early beta draw  |
| finish setting up your account |   | kort text om early access      |
| [ Verify email address ↗ ]     |   | [ View beta status ↗ ]         |
| Copy the verification link     |   | Connect or join Discord        |
+--------------------------------+   +--------------------------------+
| Didn't sign up? Ignore this    |   | Your account is ready.         |
+--------------------------------+   +--------------------------------+
```

### Verifieringsmejlet (ersätter dagens)
- Skickas vid registrering och när någon väljer att skicka mejlet igen, precis som i dag.
- Texten följer bilden, plus en rad: *"Verifying your email enters you in the early beta draw. Everyone will get access to the beta later on."*
- Längst ner: *"Didn't sign up? Ignore this email and keep the link private."*

### Välkomstmejlet (nytt)
- Skickas **en gång per konto**, när en ny medlem har bekräftat sin mejl och kommer in på sidan första gången. Bekräftelselänken leder dit direkt.
- Konton som bekräftades innan funktionen slås på får inget mejl i efterhand.
- Text: *"Your email is verified and you have a ticket in the early beta draw. A ticket doesn't guarantee an early spot, but everyone will get access to the beta later on."*
- **View beta status** leder till `/account`.
- Discord är frivilligt: *"Already in our Discord? Connect it in your account. New here? Join the SIXM Discord."*
- Om mejlet inte kan skickas fungerar välkomststegen ändå, och utskicket provas igen vid nästa besök.

### Två avvikelser från bilden
- Bildens text *"Connect Discord in your account to finish your beta signup"* tas bort, eftersom Discord nu är frivilligt.
- Länken *"Manage email preferences"* tas bort. Lovable lägger automatiskt till en avregistreringslänk längst ner i välkomstmejlet.

En del mejlprogram, till exempel Gmail, visar inte SIXM:s egna typsnitt. Där används ett liknande standardtypsnitt.

## Kontroll före leverans
- Båda mejlen granskas som bilder i mobil- och datorbredd, även med blockerade bilder.
- Tester visar att välkomstmejlet bara skickas en gång, aldrig till obekräftade eller äldre konton, och att ett misslyckat utskick inte stoppar sidan.
- Tester går igenom alla fem Discord-lägen i tabellen, och båda valen granskas på mobil och dator med simulerade svar.
- Inga testkonton skapas och inga riktiga mejl skickas. Leveransen till en riktig inkorg behöver du därför prova själv efter publicering.
- Mejlen används på joinsixm.com först när du har publicerat.

## Tekniska detaljer
- Filer som uppdateras:
  - `src/components/landing/Hero.tsx`
  - `src/components/landing/AudiencePaths.tsx`
  - `src/components/landing/Faq.tsx`
  - `src/routes/account.tsx`
  - `src/components/account/AuthForms.tsx`
  - `src/components/welcome/Welcome.tsx`
  - `src/components/tester/TesterPanel.tsx`
  - `src/components/tester/BetaTickets.tsx`
  - `src/lib/email-templates/signup.tsx`
  - `src/routes/index.tsx`, `src/routes/tester.tsx`, `src/routes/welcome.tsx`, `src/routes/__root.tsx`
- `startDiscord` får valet `connect` eller `join`. Bara `join` begär `guilds.join`; utan den behörigheten kopplar och kontrollerar `connect()` i `discord.server.ts` redan utan att lägga till någon. Ingen databasändring behövs för detta.
- `DiscordJoin.tsx`, `useDiscordActions.ts`, `DiscordPanel.tsx`, `ProfileMilestone.tsx` och `Welcome.tsx` uppdateras, liksom felmeddelanden som i dag säger "Press Join Discord again". Byte av Discord-konto använder `connect`. Saknas boten öppnar **Join Discord** inbjudningslänken.
- Regeln i `src/components/tester/AGENTS.md` om en enda Discord-knapp ersätts.
- Lottberäkningen och befintliga databasfunktioner ändras inte.
- Mejldomänen `joinsixm.com` är aktiv. Mallsystemet för appmejl saknas och skapas med `email_domain--scaffold_transactional_email_templates`; auth-mejlens sex typer och webhook behålls.
- Gemensamt mejlskal (sidhuvud, snigel, knapp, sidfot) för `signup.tsx` och nya `welcome.tsx`. Snigeln och bakgrundsmönstret renderas från `SixmSnail.tsx` till PNG i dubbel upplösning och läggs som Lovable-asset, eftersom mejlprogram inte stöder SVG. `Body` förblir `#ffffff` runt det mörka kortet.
- En migration: privat tabell i `sixm_private` med en rad per konto (försvinner med kontot) och en starttid, plus funktioner som bara servern får anropa för att reservera, slutföra eller släppa utskicket. Reservationen kräver bekräftad mejl efter starttiden; en avbruten reservation löper ut.
- `getState` i `src/lib/tester.server.ts` startar utskicket för den verifierade sessionens konto. Adressen läses på servern. Fel loggas utan mejladress. `idempotencyKey` byggs av konto-id och mallnamn; `recipient_suppressed` räknas som slutfört.
- Nytt rollback-only databastest för engångsregeln och ett apptest för utskicket.
- Reglerna om att aldrig nämna den valbara Discord-bonusen på publika sidor eller i mejl, och att inte hitta på datum, bibehålls.
- Befintliga tester (`src/test/landing.test.tsx`, `src/test/beta-signup.test.tsx`) uppdateras så att textkontrollerna speglar de nya formuleringarna, och testsviten körs för att verifiera ändringarna.