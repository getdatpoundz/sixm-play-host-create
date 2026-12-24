# Beta access med verifierat Discord-medlemskap

## Målet

En personlig inbjudningslänk ska ge chans till beta access först när fem olika personer har:

1. Registrerat ett SIXM-konto genom länken.
2. Bekräftat sin mejladress.
3. Kopplat sitt eget Discord-konto via **Connect Discord** på sajten.
4. Verifierats som medlemmar i den officiella SIXM-servern.

Fem kvalificerade inbjudningar ger en förfrågan i admin, aldrig automatiskt beta access. Ägaren väljer fortfarande **Approve** eller **Deny**.

## Verifierat utgångsläge

De installerade funktionerna `invite_confirmed` och `invite_progress` räknar i dag mejlbekräftade konton. `invite_enqueue` skapar en väntande förfrågan vid fem och lämnar befintliga beslut orörda. Admin hämtar sin räknare genom `admin_invite_counts`; godkännandet skriver i dag beslutet utan en Discord-kontroll.

Discord finns inte i den tillgängliga katalogen för App User Connectors. Därför använder vi en egen Discord OAuth-koppling till det redan inloggade SIXM-kontot, inte en ny inloggningsmetod.

## 1. Förbered Discord-appen

Skapa en app i Discord Developer Portal och registrera en exakt återvändningsadress för joinsixm.com. Planerad adress:

`https://joinsixm.com/api/public/discord/callback`

Det som behövs inför aktivering:

- Appens Client ID.
- Appens Client Secret, tillagd genom Lovables säkra formulär, aldrig i chatten.
- ID för den officiella Discord-servern, inte dess inbjudningskod.

Använd endast behörigheterna `identify` och `guilds.members.read`. Discord stöder kontroll av den godkännande personens medlemskap med dessa behörigheter; ingen bot behövs för denna lösning. Vi begär inte meddelanden, serveradministration eller automatisk anslutning till servern.

Källa: [Discord OAuth2](https://docs.discord.com/developers/topics/oauth2) och [User Resource](https://docs.discord.com/developers/resources/user).

## 2. Koppling på sajten

På **Your profile** och **Beta access** lägger vi till samma kompakta Discord-del:

- **Connect Discord** för inloggade SIXM-medlemmar.
- Status för kopplat konto och verifierat medlemskap.
- **Join Discord** om personen inte är medlem ännu.
- **Check membership** efter att personen gått med.
- Möjlighet att koppla bort kontot.

Registrering och mejlbekräftelse fortsätter fungera som i dag. Discord-steget kommer efteråt och blockerar inte vanliga konton. Besökaren måste själv godkänna kopplingen hos Discord.

Alla meddelanden på sajten skrivs på engelska, med befintliga typsnitt och två grå yttoner samt limeaccenten.

## 3. Räkna bara kvalificerade inbjudningar

Behåll befintliga inbjudningskoder och kopplingen mellan inbjudare och registrerat konto. Lägg till privat lagring för Discord-koppling och verifieringsstatus genom en additiv Drizzle-migration.

Regler:

- Ett Discord-konto kan vara kopplat till högst ett SIXM-konto åt gången.
- Varje inbjuden person räknas högst en gång och måste uppfylla båda kontrollerna: mejl och Discord.
- Namn, manuella Discord-ID:n eller en klickad inbjudningslänk är aldrig medlemsbevis.
- En lyckad medlemskontroll uppdaterar räknaren och kan skapa en väntande beta-förfrågan.
- Mejlbekräftelse och Discord-koppling får ske i valfri ordning.
- En bortkoppling eller bekräftad avsaknad av medlemskap gör att personen inte längre räknas för väntande eller nya beslut.
- Ett Discord-fel ger ingen ny verifiering. Ett tillfälligt fel behandlas inte som bevis på att personen lämnat servern.

Visa exempelvis **3 / 5 qualified invites**, med tydlig förklaring om båda kraven. Visa bara summeringar för inbjudaren, inte de inbjudnas mejladresser eller Discord-identiteter.

## 4. Admin och befintliga beslut

Admin ska visa separata sammanfattningar för mejlbekräftade respektive kvalificerade inbjudningar. Före **Approve** gör servern en aktuell medlemskontroll av tillräckligt många kvalificerade inbjudna och kontrollerar åter att minst fem uppfyller kraven.

- Gamla väntande förfrågningar får ligga kvar men kan inte godkännas genom beta-flödet utan fem kvalificerade inbjudningar.
- Nekade beslut skrivs inte över när räknaren ändras.
- Redan godkänd beta access behålls; vi drar inte automatiskt tillbaka åtkomst för befintliga testare.
- Ägarens **Deny** och **Revoke** behålls.

Vi ändrar inte roller, privata testerfiler, launcheruppdateringar eller övriga launcher-tjänster.

## 5. Säkerhet och teknisk struktur

- Discord-kopplingens start kräver verifierad SIXM-session och skydd mot förfalskade startanrop.
- Kortlivat, slumpmässigt och engångsgiltigt OAuth-state binds server-side till rätt SIXM-konto och webbläsarflöde. Använd PKCE och exakt tillåten återvändningsadress.
- Callback verifierar state och koppling innan någon uppgift sparas; inga användar-ID:n från webbläsaren får bestämma kontoägaren.
- Discord verifieras via `GET /users/@me` och `GET /users/@me/guilds/{guild.id}/member` med personens egna beviljade behörigheter. Server-ID kommer från fast konfiguration, inte användarinput.
- Lagra endast nödvändiga Discord-ID:n, status och kontrolltid. Åtkomst- och refresh-token lagras krypterat i privat lagring, med nyckel i Lovables säkra hemligheter, för förnyade medlemskontroller.
- Inga direkta klientgrants till kopplings- eller tokenlagring; RLS och smala serverfunktioner används. Radera kopplingen vid kontoradering och hantera bortkoppling samt tokenåterkallelse.
- Ingen loggning av OAuth-koder, tokens, råa Discord-svar eller privata identiteter. Privata svar använder `no-store`.
- Använd delade regler för beta-räknaren, kövillkoret och admin-godkännandet så de inte skiljer sig åt.
- Behåll befintliga funktioners svarsfält för kompatibilitet och lägg till kvalificerad räknare separat. Byt inte betydelsen av mejlbekräftad räknare i tysthet.
- Ingen återkommande polling eller cron. Återanvänd kontroller högst 24 timmar för visad räknare; godkännande kräver färska lyckade kontroller. Föråldrade kontroller räknas inte som aktuell behörighet.
- Begränsa arbetet till den aktuella inbjudarens konton och avbryt när fem aktuellt kvalificerade hittats vid godkännande.

Logik placeras i en separat Discord-modul under `src/lib`, delad UI under befintliga kontodelar och endast callback under `src/routes/api/public`. Alla databasändringar går via det normala migrationsverktyget.

## 6. Verifiering och aktivering

Behåll små tester för reglerna och kör ett rollback-only databastest med syntetiska konton:

- Fem mejlbekräftade utan Discord ger ingen behörighet.
- Fyra kvalificerade plus en som saknar ett krav ger ingen behörighet.
- Fem kvalificerade ger pending, aldrig approved.
- Dubbla Discord-kopplingar, självinbjudningar och omspelat OAuth-state avvisas.
- Bortkoppling, utgånget samtycke och lämnad server blockerar nya godkännanden när kraven inte längre nås.
- Tillfälliga Discord-fel blockerar godkännande säkert utan att radera tidigare beslut.
- Båda ordningarna för mejlbekräftelse och Discord-koppling fungerar.
- Privata uppgifter är inte tillgängliga för andra användare eller utloggade.

Kontrollera utloggade och inloggade vyer, återgång från Discord samt adminflödet. Verklig medlemskontroll kräver den konfigurerade Discord-appen och en person som frivilligt kopplar sitt konto; inga meddelanden skickas till serverns medlemmar.

Bygg och testa först. Ägaren publicerar själv när kopplingen är konfigurerad; den officiella callbacken kan inte användas av besökare förrän den finns på den publicerade sajten. Inga releaser eller privata ZIP-filer publiceras.
