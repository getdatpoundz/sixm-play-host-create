# SIXM: fokus på tillväxt, med hela plattformen öppen för admins

## Mål

Den publika sajten driver tre saker: beta-registrering, Discord och partnerskap. Allt annat visar "Coming soon" för besökare och medlemmar men fungerar fullt ut för admins. Varje funktion kan sedan öppnas för sig.

## Läget i dag

- Marketplace, Documentation och Servers visar redan "Coming soon", men **även för admins**, eftersom en gemensam spärr stänger allt för alla.
- Serverhosting, dashboard och FiveM-kontrollen visas bara för admins. Övriga skickas till startsidan utan förklaring.
- Spärrarna sitter främst i sidorna. En inloggad medlem kan fortfarande anropa funktioner bakom marknadsplatsen och serverhostingen direkt.
- Det finns ingen partnerskapssida och inget sätt att anmäla intresse.
- Admin-märkningen finns på många ställen, skriven "(admin)".

## Vem ser vad

| Funktion | Besökare och medlemmar | Admin |
|---|---|---|
| Beta Signup, Discord, Partnerships | Öppet | Öppet |
| Marketplace | Coming soon | Marketplace (Admin) |
| Server Hosting | Coming soon | Server Hosting (Admin) |
| Server Browser | Coming soon | Server Browser (Admin) |
| Documentation | Coming soon | Documentation (Admin) |
| Developer Tools | Coming soon | Developer Tools (Admin) |
| Public Download | Coming soon | Download (Admin) |

Godkända betatestare behåller sin privata nedladdning på `/tester`. Biljetter, dragning, godkännanden och tidigare återkallelser ändras inte.

## Det som byggs

### 1. En strömbrytare per funktion
- Ny del i adminpanelen: **Feature access (Admin)**, med sex rader som var och en är "Coming soon" eller "Public".
- Alla sex börjar som "Coming soon". Ett byte kräver bekräftelse, gäller direkt och sparas i adminloggen.
- När en funktion öppnas försvinner dess "(Admin)" och "Coming soon", och sidan blir synlig för sökmotorer.
- Public Download kan inte öppnas förrän en publik fil är vald. Den gamla 0.15.0-länken aktiveras inte av misstag.

### 2. Partnerships
- Ny publik sida `/partners` och en kort del på startsidan för serverägare, RP-communities, utvecklare och content creators.
- Formulär: namn, e-post, typ av partner, community eller kanal, länk och meddelande. Inget konto krävs.
- Varje anmälan sparas i **Partnerships (Admin)** med status New, Contacted, Accepted eller Declined.
- Projektets ägare får också ett mejl per anmälan, till adressen hen loggar in på Lovable med.
- Inga påhittade partners, siffror, förmåner eller svarstider.

### 3. Enklare publik sajt
- Menyn blir Beta, Discord, Partnerships, Roadmap och Coming soon. Admins får i stället direkta länkar till alla sex funktioner.
- Startsidans ordning: öppning med registrering och Discord, FiveM-delen, så fungerar betan, Discord, Partnerships, launchern, roadmap och FAQ.
- FiveM-delen ligger kvar direkt under öppningen, som du tidigare bestämt. För besökare leder den nu till partnerskap för serverägare.
- FAQ, sidfot, roadmap och delningstexter stämmer med tabellen ovan. All text på sajten är fortsatt på engelska i nuvarande stil.

### 4. Tydliga "Coming soon"-sidor
- Alla sex funktioner får en egen sida med kort förklaring, registrering och Discord.
- Djuplänkar, till exempel till ett visst skript, visar samma sida i stället för att skicka folk till startsidan.
- Developer Tools samlar FiveM-kontrollen, server-API:et och skriptstatus på ett ställe för admins.
- Download (Admin) leder till den befintliga privata testversionen.

### 5. Kontroll på serversidan
- Servern kontrollerar behörigheten vid varje läsning och ändring, inte bara när sidan visas.
- Direkt databasåtkomst och filuppladdning följer samma regel. Guidernas text skickas inte till andra än admins.

## Konsekvenser

- Det finns 7 registrerade servrar, varav 6 tillhör medlemmar, och 2 medlemsskript. **Inget raderas**, men medlemmarna når dem inte förrän funktionen öppnas.
- Medlemmar som laddat ner skript kommer inte åt sitt bibliotek under tiden.
- Medlemsservrar kan inte ansluta till SIXM:s molntjänst medan hosting är stängt. Ingen server är ansluten just nu.
- Förhandsvisningen och den publika sajten delar databas. Databasspärrarna gäller därför så snart de läggs in, medan sidorna ändras först när du publicerar.

## Ingår inte

- Ingen publicering, inga ändringar i Discord, ingen dragning och inga nya behörigheter.
- Launcherns vänner, inbjudningar, matchmaking och automatiska uppdateringar rörs inte.
- Betalningar och nya funktioner i marknadsplatsen eller hostingen.

## Tekniska detaljer

- **Tillstånd:** ny tabell `public.feature_access` (`feature`, `is_public`, `updated_at`, `updated_by`) med sex fasta rader. Alla får läsa status; ingen klient får skriva. En service-role-funktion ändrar raden och skriver till `admin_actions` i samma transaktion.
- **Gemensam regel:** `public.feature_allowed(feature)` = funktionen är publik eller anroparen är admin. Den används i databasreglerna och genom en gemensam servervakt. Saknad rad eller fel betyder stängt.
- **Databasregler:** `scripts`, `script_versions`, `creators`, `script_downloads`, `servers`, `membership_plans`, uppladdning till `script-files` samt `server_directory` får villkoret. Läsreglerna för adminroller behålls. `tester_access` och `sixm-testers` ändras inte.
- **Serverfunktioner:** alla marknadsplats- och serverfunktioner får vakten före sin nuvarande ägar- eller personalkontroll. Admin-granskning kräver fortfarande adminroll även när funktionen är publik.
- **Publika läsningar:** `listScripts` och `getScript` får en variant som skickar med adminens session; utan session gäller den publika regeln. Server Browser läser med den inloggades session.
- **Server-API:** `server_agent_register`, heartbeat och övriga agentanrop nekar servrar vars ägare inte har tillgång till hosting.
- **Documentation:** innehållet flyttas till en servermodul bakom en skyddad funktion. Bara den publika sammanfattningen ligger i webbläsarkoden.
- **Sidor:** `betaSignupOnly` och `redirectIfComingSoon` ersätts av en `FeatureGate`. Status hämtas på servern och adminrollen från `AuthProvider`. Skyddat innehåll och dess datafrågor startar inte innan rollen är känd. `RequireAdmin` används fortsatt för adminpanelen.
- **Sökmotorer:** `noindex` och sitemap följer funktionens aktuella status.
- **Partnerskap:** ny tabell `public.partner_inquiries` utan klientåtkomst, validering på servern, dolt skräppostfält och `notifyOwner` efter sparning. Listan läses och ändras via admin-serverfunktioner.
- **Regler och dokumentation:** `AGENTS.md`, `roadmap.md` och minnesfilerna uppdateras.

## Kontroller före leverans

1. Tester för besökare, medlem, godkänd testare och admin mot alla sex funktioner, både stängda och öppna, inklusive direkta serveranrop.
2. Databastester med påhittade konton som rullas tillbaka: öppning av en funktion får inte öppna någon annan.
3. Befintliga tester för beta, Discord, vänner, matchmaking och testversioner körs igen.
4. En testanmälan genom partnerformuläret: sparad, synlig för admin och mejlad till ägaren. Därefter tas testraden bort.
5. Startsida, meny, partnersida, "Coming soon"-sidor och adminvyer granskas på dator och mobil. Om inloggad admin inte går att testa med ett riktigt konto säger jag det tydligt.

## Ordning

1. Funktionsstatus, databasregler och servervakt.
2. Sidspärrar, menyer och "(Admin)"-märkning.
3. Partnerships med formulär och adminlista.
4. Startsida, FAQ och övriga texter.
5. Tester och visuell granskning.
