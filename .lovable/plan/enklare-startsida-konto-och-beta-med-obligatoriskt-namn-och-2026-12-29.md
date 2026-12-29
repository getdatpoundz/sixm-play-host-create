# Enklare startsida, konto och beta, med obligatoriskt namn och Discord

## Mål
Besökaren ska snabbt förstå vad SIXM är, gå med i betan och komma in i er Discord. `/tester` och `/account` ska visa en sak i taget. All text på hemsidan är fortsatt på engelska.

## 1. Startsidans ordning
1. Hero
2. How to enter the beta
3. Discord
4. Partnerships
5. FiveM to SIXM, kortare: rubrik, bild, en kort text och knappen till partnerskap. De fyra stegen tas bort.
6. Launcher
7. Roadmap
8. FAQ och avslutande signup

Detta ersätter din tidigare ordning med FiveM direkt under hero. Betan och Discord är huvudmålen nu, och FiveM-verktyget är inte öppet än.

## 2. Hero
- Rubrik: **GTA VI multiplayer** i vitt, **built around your community** i grönt.
- Knapparna ligger kvar under texten men blir tydligt större. **Sign up for beta** är störst och grön, **Join Discord** är sekundär.
- På mobil får båda full bredd, under varandra.
- Snigeln, typsnitten och färgerna behålls.

## 3. Signup
1. **Create account:** display name, e-post och lösenord. Alla tre krävs. Ett upptaget eller otillåtet namn visas direkt vid fältet.
2. **Confirm email:** som i dag, med knappen för att skicka mejlet igen.
3. **Join and connect Discord:** gå med i SIXM-servern och koppla sedan kontot. Om medlemskapet inte syns än finns **Check again**.
4. **You're in the draw:** kontot är klart och får sin lott.

Ett konto som stannar halvvägs kan logga in och fortsätta där det slutade. Om någon hinner ta namnet före bekräftelsen får personen välja ett nytt.

## 4. Regler för lotter
- **Nya konton:** får sin lott när e-post, namn och medlemskap i SIXM-servern är klara. Lämnar de servern pausas lotten tills de är tillbaka och har kontrollerats igen.
- **Befintliga konton:** behåller sin lott och ser bara en liten påminnelse om det som saknas. Det gäller även konton som skapats men inte bekräftats före starten; de får sin lott när mejlet bekräftas.
- Inbjudningar ger lotter som i dag. Godkända testare och admins påverkas inte.
- Kravet börjar gälla när du trycker på en engångsknapp i adminpanelen, **Start new signup rules (Admin)**. Tryck på den direkt efter publicering. Annars skulle personer på den gamla hemsidan gå miste om lotten utan att få veta varför.

## 5. `/tester`
En centrerad sida i en kolumn:
- **Inte klar:** en kort checklista med tre steg och en tydlig knapp för nästa steg.
- **Klar:** status, antal lotter och inbjudningslänk med **Copy link**.
- Milstolparna blir en rad med nästa mål. Reglerna ligger i en utfällbar **How the draw works**.
- Discord visas bara om något behöver göras.
- **Godkänd testare:** nedladdningen ligger överst. Filstorlek och kontrollsumma ligger i en utfällbar del.

## 6. `/account`
- **Utloggad:** ett centrerat formulär med en kort mening. Punktlistan bredvid tas bort.
- **Inloggad:** en kolumn med namn och bild, e-post, Discord-status, en rad med länk till betan och **Sign out**. Admins ser också länken till adminpanelen.
- Dubbla Discord-knappar och den avstängda nedladdningsknappen tas bort från sidan.

## Kontroll
- Hela flödet på mobil och dator: ny användare, avbruten signup, upptaget namn, inte med i servern, befintligt konto och godkänd testare.
- Automatiska tester för vem som får en lott, före och efter att kravet startar.
- Testerna använder simulerade konton och mejl. En riktig Discord-koppling behöver du prova själv i förhandsvisningen.

## Tekniska detaljer
- Startsidan: ordningen i `src/routes/index.tsx`, ändringar i `Hero.tsx`, `Buttons.tsx` (ny storlek) och `ServerOwners.tsx`. Radbrytning och layouthopp kontrolleras med fördröjda typsnitt på mobil, surfplatta och dator.
- Namnet valideras med `nameProblem` och en serverfunktion som bara svarar om namnet är ledigt. Det skickas med registreringen och sparas via befintliga `saveName` vid första inloggade besöket. Obekräftade konton kan därför inte blockera namn. Namnformatet ändras inte.
- Migration: en inställningsrad med starttid, tom från början, utan klientåtkomst. En adminkontrollerad funktion sätter den en gång och loggar det.
- `sixm_private.beta_pool` och `beta_tickets()` använder samma villkor: kontot skapades före starttiden, eller har namn och verifierat medlemskap. `beta_tickets()` returnerar även vad som saknas och 0 grundlotter tills kontot är klart.
- `beta_checks_due` och kontrollen före dragning utökas till nya kontons eget medlemskap. I dag kontrolleras bara inbjudna personers.
- `beta_accounts` behålls oförändrad, eftersom inbjudningar och adminkontroller använder den.
- `AccountShell` får ett centrerat läge. `TesterPanel`, `BetaTickets`, `DiscordConnection`, `AccountPanel` och `AuthForms` förenklas.
- Returadressen till betan behålls i alla bekräftelsemejl. Texter som säger att Discord är frivilligt uppdateras i FAQ, betastegen, signup och Discord-rutan.
- Tester: `beta-signup`, `beta-draw`, `tester`, `landing` och `supabase/tests/beta_draw_selftest.sql`.
