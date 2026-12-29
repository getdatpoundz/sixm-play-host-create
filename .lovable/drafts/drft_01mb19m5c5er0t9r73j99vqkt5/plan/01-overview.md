# Join Discord med ett tryck, och enkelt att byta konto

## Mål
I "Complete your profile" finns bara ett Discord-steg: gå med i SIXM Discord. Knappen heter **Join Discord**. Samma tryck kopplar Discord-kontot till SIXM-kontot, lägger till personen i servern och ger rollen SIXM Verified när medlemskapet är bekräftat.

Discord visar fortfarande sin egen godkännanderuta en gång. Den går inte att ta bort: det är så SIXM får veta vilket Discord-konto personen har.

## Vad som ändras

### Complete your profile
- Tre steg i stället för fyra: Create SIXM account (25 %), Verify email (50 %), Join SIXM Discord (100 %). Det separata steget "Connect Discord" försvinner.
- Belöningen +1 ticket ligger kvar i slutet av mätaren när bonusen är på.
- En blå knapp: **Join Discord**. Under den: "Your Discord account is linked to SIXM at the same time."
- Samma knapp och text i välkomststeget på /welcome. "Maybe later" finns kvar.

### Efter trycket
- Allt klart: personen kommer tillbaka och ser att Discord är klart.
- Serverns regler är inte godkända: en tydlig uppmaning att godkänna dem i Discord. När personen kommer tillbaka till SIXM-fliken kontrolleras medlemskapet automatiskt. "Check again" finns kvar som reserv.
- Personen avbryter: inget ändras och **Join Discord** går att trycka på igen.

### Byta Discord-konto
- Profilen visar vilket konto som är kopplat, till exempel "Connected as arya", så att ett felval syns direkt.
- Knappen **Change Discord account** finns på /account, och i välkomststegen så snart ett konto är kopplat.
- En kort text förklarar att man byter konto på Discords sida innan man godkänner, eftersom Discord annars använder kontot som redan är inloggat i webbläsaren.
- Man behöver inte koppla bort det gamla först. Det gamla kontot ligger kvar tills det nya har godkänts, så ett avbrutet byte förstör inget.
- Efter bytet kopplas det gamla kontot loss och förlorar rollen SIXM Verified. Det blir kvar som vanlig medlem i servern.
- Det nya kontot går med i servern och får rollen. Bonuslotten följer med och blir aldrig två. Är det nya kontot inte bekräftad medlem ännu pausas bonusen tills det är klart.
- Väljer man samma konto igen säger sidan det och förklarar hur man väljer ett annat.
- Är det nya Discord-kontot redan kopplat till ett annat SIXM-konto stoppas bytet, och den gamla kopplingen ligger kvar. Det skyddar mot dubbla bonuslotter.

"Disconnect" finns kvar för den som vill koppla bort helt.

## Vad som inte ändras
- Discord är frivilligt och grundlotten påverkas inte.
- Lottregler, dragning, bonusreglage, inbjudningar och startsidans vanliga Discord-länkar.
- Den som går med via en vanlig inbjudningslänk kopplas inte automatiskt. De trycker på **Join Discord** på SIXM och blir då bara kopplade, eftersom de redan är med.

## Tester
- Apptester: ny medlem, redan medlem, regler ej godkända, avbrutet, byte till nytt konto, samma konto igen, upptaget konto, blockerat konto, och att fel under bytet inte tar bort den gamla kopplingen.
- Databastester med påhittade konton som tas bort efteråt: byte ger högst en bonuslott, gamla kontots roll köas för borttagning och gamla kontonamnet försvinner.
- Webbläsartest med simulerade Discord-svar på dator och mobil: /account och /welcome, byte, tangentbord.
- Hela testsviten och bygget.

Själva bytet på Discords sida kan bara provas med riktiga konton. Det testar du i förhandsvisningen med två egna Discord-konton: gå med med det ena, byt till det andra och se att rollen flyttas.

Inget publiceras och ingen dragning körs.

## Tekniska detaljer
- `profileMilestone` i `src/lib/tester.ts`: tre steg med 25/50/100. `ProfileMilestone.tsx` får tre kolumner.
- `DiscordJoin.tsx`: en primärknapp i alla lägen. Utan bot startar knappen kopplingen och visar därefter serverlänken. Utan Discord-inställningar är den bara serverlänken.
- `useDiscordActions.ts`: kontroll när fliken blir synlig, bara för kopplade som inte är medlemmar och högst var tionde sekund.
- `connect` i `discord.server.ts`: läs den tidigare kopplingen före `discord_link_save`. Vid nytt Discord-id återkallas den gamla token efter lyckad sparning. Nytt utfall `unchanged` när samma konto redan var bekräftad medlem.
- Migration, bakåtkompatibel: nullbar `discord_links.discord_name`, utan klientåtkomst. `discord_link_save` behåller sin signatur men nollställer namnet när Discord-id ändras.
- Namnet hämtas från svar som redan läses (`/users/@me` och medlemskontrollen) och skickas bara till kontots ägare. Äldre kopplingar visar "Connected" tills nästa kontroll fyller i namnet.
- Rollflytten använder befintliga `discord_role_track` och `discord_role_sync`, med timkontrollen som reserv.
- `DiscordPanel.tsx`, `Welcome.tsx`, `BetaStatus.tsx`, `BetaTickets.tsx`, FAQ, `AudiencePaths.tsx` och bekräftelsemejlet: "Connect Discord" blir "Join Discord" där det avser steget.
