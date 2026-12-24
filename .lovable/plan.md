# Ny design för hela SIXM-sajten

## Vad som är fel idag

- Öppningen på startsidan är blå, men resten av sajten ligger på en nästan svart bakgrund med vit text och lime. Det är två olika färgvärldar på samma sida.
- Nästan varje del ser likadan ut: mörk yta, tunn linje, stor kursiv rubrik, text. Inget sticker ut och inget känns levande.
- Undersidorna (konto, marketplace, tester, admin) har egna, avskalade sidhuvuden och känns som en annan sajt än startsidan.
- Det finns nästan inget som visar att det finns människor här: inga profiler i menyn, ingen tydlig plats för communityn.

## Riktning

FiveM-inspirerad layout i SIXM:s egen stil, enligt skiss D som du valde riktning från.

- **En färgvärld på alla sidor:** blågrå och marinblå ytor i tre nivåer i stället för svart, lime för det viktigaste, benvitt för enstaka ljusa block som bryter av.
- **Samma typsnitt som idag:** Big Shoulders Display, Barlow och JetBrains Mono. Logotypen rörs inte.
- **Rytm:** varannan del byter ton (mörkblå, blågrå, ljus), så sidan inte blir en enda lång mörk yta.
- **Liv utan effekter:** mjuka knappreaktioner, kort som lyfter vid pekning, innehåll som tonar in en gång vid scroll. Ingen ständig animation eller glöd.
- **Ärlighet behålls:** inga påhittade spelarsiffror, omdömen eller påståenden om öppna servrar. Download soon förblir inaktiv, FiveM-importen märks "In testing".

## Gemensamt för alla sidor

1. Nya färger i ett steg, så att hela sajten byter från svart till blågrått samtidigt.
2. Samma sidhuvud och sidfot överallt, i stället för de avskalade varianterna på konto, marketplace, tester och admin.
3. Inloggad medlem ser sin profilbild och sitt namn i sidhuvudet i stället för ordet "Account".
4. Gemensamma byggstenar: knappar, kort, statusetiketter och rubriker som ser likadana ut på alla sidor.
5. Ett återkommande community-block: "Join the community" med Discord, vad som händer där (preview, feedback, dev-talk, creator-collabs) och Register now.

## Sida för sida

### Startsidan `/`
```text
Öppning (tvådelad): rubrik + Register now  |  launcherbilden
Statusrad: Launcher ready · Multiplayer in development · Public servers later
FiveM-flytt i fyra steg, "In testing" (blågrå del)
Launchern: stor riktig skärmbild + fyra punkter (marinblå del)
Play / Host / Create: tre kort med ikon och länk (ljus del)
Community: Discord-kanalerna, creators och utvecklare sökes
Var vi står: det som är klart, pågår och kommer
FAQ + avslutande Register now
```
Öppningen blir luftigare med mindre rubrik, som på FiveM. Den stora VI-symbolen ligger kvar som diskret bakgrund.

### Server hosting `/server-hosting`
- Samma tvådelade öppning som startsidan.
- Två tydliga vägar sida vid sida: "Start from scratch" och "Move from FiveM".
- Stegen som en numrerad tidslinje, status på varje steg, community-blocket i slutet.

### Documentation `/docs`
- Fast sidomeny till vänster (Play, Host, Create scripts, Reference) och innehåll till höger.
- Varje guide får en statusetikett (Available, In testing, Planned) och en "On this page"-lista.
- Lugnare läsyta: ljusare blågrå bakgrund, bredare radavstånd.

### Marketplace `/marketplace` och skriptsidor
- Öppning med sök och kategorier som klickbara etiketter.
- Skriptkort med kategori, skaparens namn och profilbild samt nedladdningar (riktiga tal).
- Skriptsidan: tydlig nedladdningsruta till höger, beskrivning och installationsguide till vänster, versionshistorik under.
- Tomt läge som bjuder in: "Be the first to publish".
- Dashboard, publicera, redigera och granska får samma kort och formulärstil.

### Konto `/account` och `/reset-password`
- Utloggad: tvådelad vy med formuläret till höger och tre korta skäl att registrera sig till vänster.
- Inloggad: en riktig profilsida med stor profilbild och namn överst, sedan tydliga kort för Profile, Marketplace, Tester access och Sign out, i stället för en lång smal kolumn.

### Tester `/tester`
- Statuskort överst (ingen åtkomst, väntar, godkänd) med tydlig färg per läge.
- Nedladdningskort med version, storlek och kontrollsumma, stegen 1–3 för installation bredvid.

### Admin `/admin`
- Samma färger och kort som resten, men tätare: siffror överst, flikar, tabeller med tydligare rader.
- Inga ändringar i vad admin kan göra.

## Ordning

1. Färger, typografiska nivåer och gemensamma byggstenar; sidhuvud och sidfot på alla sidor.
2. Startsidan.
3. Konto och profil.
4. Marketplace.
5. Server hosting och Documentation.
6. Tester och Admin.
7. Kontroll på dator och mobil efter varje steg. Inget publiceras utan att du ber om det.

## Tekniska detaljer

- Alla färger ändras i tokens i `src/styles.css`: `--background`, `--card`, `--surface`, `--secondary`, `--muted`, `--accent`, `--border` flyttas från nästan svart (ljushet 0.12–0.19, nästan ingen färgton) till samma blå ton som `--hero`, plus en ny ljus yta med egen textfärg. `--hero` blir en nivå i samma skala i stället för en egen färg. Lime (`--primary`) är oförändrad.
- Delade byggstenar läggs i `src/components/landing/` (befintliga `Buttons`, `SectionHeading`) och ett nytt gemensamt sidskal som `AccountShell`, `MarketplaceShell` och `AdminShell` bygger på.
- Profilbilden i sidhuvudet läser medlemmens egen profil med befintliga `useProfile` och `useAvatarUrl`.
- Skaparens profilbild på skriptkort kräver att andra kan se den bilden. Idag kan varje konto bara läsa sin egen profil, så det steget behöver en smal läsväg för publicerade skapare. Det görs först när du säger till; tills dess visas bara skaparens namn.
- Ingen ändring av inloggning, testeråtkomst, uppdateringar, marketplace-regler eller admin-funktioner. Befintliga tester ska fortsatt gå igenom.
- Oanvända delar (`Features`, `HowItWorks`, `Roadmap`, `Contribute`, `TechnologyStrip`) tas bort eller återanvänds för de nya delarna.

## Valfria idéer

- Visa riktigt antal registrerade konton på startsidan ("X members registered"), hämtat från databasen.
- En offentlig profilsida per medlem när vänfunktionen finns.
- Ett ljust läge som alternativ.
