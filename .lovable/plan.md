# Ny startsida för SIXM

## Mål och riktning

Gör startsidan mer som en egen spelplattform och mindre som en stapel likadana informationssektioner. Besökaren ska snabbt förstå vad SIXM är, varför en befintlig FiveM-serverägare ska vara intresserad och vad man kan göra idag.

Behåll mörkblått, limegrönt, den befintliga logotypen och stora rubriker. Använd varierad komposition, tunna avdelare och få tydliga knappar – inga bildbakgrunder, nya AI-bilder, glöd eller återkommande rutnät med kort.

Nuvarande startsida har tio huvudsektioner. Förslaget ersätter dem med sex huvudblock, samt sidhuvud och sidfot. All text på själva webbplatsen förblir på engelska.

## Föreslagen sidordning

```text
Kompakt befintligt sidhuvud
│
1. Kort öppning: SIXM + registrering + nedladdningsstatus
│
2. FiveM → SIXM: ta med ditt befintliga serverarbete
│
3. Launcher: stor riktig skärmbild
│
4. Play / Host / Create + script marketplace
│
5. Status + community + early access
│
6. Kort FAQ
│
Sidfot
```

## 1. Kort öppning med tydlig prioritering

**Utseende:** Mörkblå panel med det stora diskreta VI-motivet. Stor rubrik till vänster, mindre handlingsyta till höger. Öppningen ska inte kräva en hel skärm på dator.

**Innehåll:** Behåll budskapet om nästa generation GTA VI-multiplayer, men korta brödtexten till två meningar. Beskriv utvecklingsstatus utan en lång lista funktioner.

**Handlingar:**
- `Register now` är huvudknappen, med tydligt early-access-budskap utan att lova omedelbar åtkomst.
- `Join Discord` är sekundär.
- Den stora `Download soon` behåller limekanten och saknar aktiv nedladdning.
- Den mindre `Create your own server` ligger direkt under och öppnar `/server-hosting`.
- Behåll en diskret väg till testeråtkomst, utan att ändra behörigheter eller testerflödet.

Lägg en kort statusrad i panelens nederkant: launcher klar, multiplayer under utveckling, publika servrar kommer senare. Flytta inte in hela roadmapen här.

## 2. FiveM till SIXM – sidans viktigaste nya sektion

**Föreslagen rubrik:** `Your FiveM server. A new chapter.`

**Utseende:** En bred, asymmetrisk sektion. Stor rubrik och kort förklaring på ena sidan; ett tydligt flyttflöde på den andra. Inte tre generiska funktionskort.

```text
Existing FiveM setup
        ↓
Analyze server.cfg
        ↓
Review resources & dependencies
        ↓
Adapt for SIXM
```

**Budskap:** Du behöver inte börja planeringen från noll. SIXM utvecklar ett verktyg som läser befintlig konfiguration och hjälper dig se vad som behöver granskas och anpassas.

Beskriv enkelhet genom ett begripligt arbetsflöde, inte genom ett obekräftat löfte om att hela servern fungerar med ett klick. Importen beskrivs i nuvarande dokumentation som under testning och utan garanterad kompatibilitet.

**Innehåll:**
- Ta utgångspunkt i befintlig `server.cfg`.
- Identifiera resurser och beroenden att granska.
- Planera anpassningen av scripts och serverupplägg.
- Visa `In testing` tydligt men diskret.
- Kort notis: resurser kan behöva ändras; automatisk full konvertering utlovas inte.

**Handlingar:** `Explore server hosting` till `/server-hosting` och `Read about FiveM import` till `/docs#fivem-import`. Ingen fungerande importknapp eller filuppladdning införs.

Undvik FiveM-logotyp och påståenden om samarbete; använd textetiketter och SIXM:s egen stil.

## 3. Launchern som visuell höjdpunkt

**Föreslagen rubrik:** `One launcher. Your way into SIXM.`

**Utseende:** En stor, rak launcher-visning över större delen av sidans bredd. Diskret ram, ingen låtsaswebbläsare, inga överdrivna perspektiveffekter. Kort rubrik ovanför och högst tre korta förklaringar under eller bredvid.

Ägaren skickar en riktig launcher-skärmbild. Använd den faktiska bilden i stället för att hitta på gränssnittet. Den slutliga beskärningen och förklaringarna bestäms efter att bilden har granskats. Låt hela relevanta gränssnittet synas och håll texten läsbar.

Den befintliga femflikarsvisningen ersätts av en tydligare huvudbild. Visa endast funktioner som bilden och bekräftat underlag faktiskt stöder. En skärmbild är inte bevis för att publik multiplayer är tillgänglig.

Märk bilden som `Launcher preview` med kort aktuell tillgänglighetsinformation. Om någon illustrerad mockup används tillfälligt ska den uttryckligen heta `Interface Preview`; ingen ny illustration skapas som ersättning för den utlovade bilden.

## 4. Play / Host / Create – kortare, med marketplace i samma block

**Föreslagen rubrik:** `Play it. Host it. Build for it.`

**Utseende:** Tre kompakta redaktionella rader med stor etikett till vänster och en kort förklaring samt länk till höger. Ingen lång trefaldig sektion och inga dolda texter bakom automatisk växling.

- **Play:** Free Roam med vänner är målet. Registrering är öppen, publikt spel kommer senare.
- **Host:** Bygg en egen community eller anpassa ett FiveM-upplägg. Länk till hostingsidan; hosting markeras som planerad.
- **Create:** Dela gratis scripts och bidra till SIXM. Länk till marketplace.

Lägg en tydlig marketplace-rad längst ned: `Build the next layer of SIXM.` med `Explore scripts` och en sekundär väg för att publicera scripts. Beskriv granskning före publicering och gratis scripts först. Visa inga påhittade produkter, priser eller antal.

## 5. En samlad status- och communitysektion

**Föreslagen rubrik:** `Be part of what comes next.`

**Utseende:** Kompakt tvådelad sektion: en enkel statuslista på mörk bakgrund följd av en tydlig limegrön registreringsyta. Det blir sidans andra stora visuella accent, inte en ny lång roadmap.

**Statuslista:**
- Öppet idag: konto och gratis script marketplace.
- Nuvarande utveckling: multiplayer networking; launcher klar.
- Nästa steg: publika servrar och nedladdningar.
- Därefter: egna servrar och FiveM-anpassning; betalda scripts senare.

Inga utlovade datum eller påhittade framstegsprocent.

**Community:** Två korta rader för utvecklare respektive kreatörer, med en gemensam Discord-handling. Behåll rekryteringens syfte men flytta långa kanal- och rollinstruktioner bort från startsidans huvudflöde.

**Registrering:** `Be one of the first in.` med `Register now`, utan löfte om att registrering automatiskt ger testeråtkomst. Behåll eventuell tester-länk diskret.

## 6. FAQ som löser de viktigaste invändningarna

**Utseende:** Smalare, lugn sektion med öppningsbara frågor. Cirka sex huvudfrågor i stället för tio långa svar.

Prioritera:
1. Vad är SIXM och hur hänger det ihop med GTA 6?
2. Kan jag ladda ned eller spela nu?
3. Vad ger en registrering idag?
4. Kan jag flytta min FiveM-server och fungerar alla resurser?
5. Kan jag skapa en egen server eller dela scripts?
6. Är SIXM kopplat till Rockstar eller FiveM?

Behåll kravet på eget kompatibelt spel och informationen om oberoende i relevanta svar. Undvik trailerrelaterade frågor om ingen trailer visas på sidan.

## Vad tas bort eller slås ihop?

- `How it works` lämnar startsidan som egen sektion; installationsdetaljer hör hemma i dokumentationen.
- Den långa `AudiencePaths` blir de korta Play / Host / Create-raderna.
- Den dubblerande featurelistan tas bort som eget block.
- `ServerOwners` ersätts av den framträdande FiveM-sektionen och Host-raden.
- Den långa roadmapen kortas till en gemensam statuslista.
- Rekrytering och avslutande registreringssektion slås ihop.
- Teknikraden och game modes-korten återinförs inte.

## Mobil och interaktion

- Samma innehållsordning på mobil; inget viktigt döljs.
- FiveM-flödet blir vertikalt, utan sidscrollning.
- Launcherbilden visas utan beskärning som tar bort viktig information. Möjlighet att förstora kan läggas till om den verkliga bilden behöver det.
- Knappar staplas med registrering först. Download soon och den mindre serverknappen hålls ihop.
- Diskreta övergångar utan autoplay eller parallax. Respektera minskad rörelse.
- Tydliga tangentbordsmarkeringar och tillräcklig kontrast.

## Teknisk avgränsning

Endast startsidans presentation, innehåll och relevanta sökmetadata ändras. Sektionerna ligger kvar i `src/components/landing/` och komponeras i `src/routes/index.tsx`; färger och typsnitt kommer från `src/styles.css`.

Bevara befintliga fungerande destinationer och kontrollera länkar i sidhuvud/sidfot som påverkas när gamla sektioner tas bort. Behåll naturliga GTA 6 / GTA VI- och FiveM-importtermer i rubriker och beskrivning, utan keyword stuffing eller löfte om förstaplats på Google.

Den uppladdade launcherbilden lagras som en appresurs först när den faktiskt skickats och godkänts för användning. Ingen launcher-ZIP hanteras.

Inga ändringar i konton, adminpanel, testeråtkomst, marketplace-regler, TURN, hemligheter, databas eller launcherfunktioner. Ingen publicering ingår.

## Genomförandeordning och kontroll

1. Godkänn struktur och visuell riktning.
2. Ta emot launcher-skärmbilden och kontrollera vad som kan visas utan privata uppgifter.
3. Gör den kortare öppningen och nya FiveM-sektionen.
4. Placera den riktiga launcherbilden och anpassa förklaringarna till den.
5. Slå ihop resterande innehåll till Play / Host / Create, status/community och FAQ.
6. Kontrollera dator och mobil, länkar, tangentbord, bildläsbarhet och att inga planerade funktioner framställs som tillgängliga.
7. Kontrollera typfel och sökmetadata. Lämna resultatet i förhandsvisningen utan att publicera.

Planen kan godkännas nu. Den slutliga launcher-visningen väntar på ägarens skärmbild.
