# Klargör att lottdragningen gäller tidig betaåtkomst

Syftet är att tydliggöra överallt på hemsidan där lotterna och dragningen nämns att **lotterna bara gäller tidig betaåtkomst (early beta access)** och att **alla kommer att få tillgång till betan framöver** när den öppnar bredare. Inga funktioner, lottregler eller vyer ändras – enbart texterna, som fortsätter vara på engelska enligt sidans stil.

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
  - Bonuskortet (när Discord-bonusen är påslagen) nämner *"one more ticket in the early beta draw"*.

### 4. Konto- och betaöversikten (`/account` inloggad)
- **Dina lotter:** En kort underrubrik under *"Your tickets"* som direkt säger *"For early beta access — everyone gets beta access later."*
- **Statusblocket ("You're in the draw"):** Förtydligar att lotterna gäller tidig betaåtkomst, att vinnare dras slumpvis och godkänns av SIXM, och att alla kommer få tillgång till betan framöver.
- **Regellistan ("How the draw works"):** Får en inledande punkt som slår fast att dragningen gäller tidig betaåtkomst och att betan öppnar för alla senare.
- **Delningstexten för inbjudningslänken:** Uppdateras till *"early beta draw"*.

### 5. Verifieringsmejlet och sidbeskrivningar
- **Verifieringsmejlet:** Sidfoten förtydligar att bekräftad mejl ger en lott i *the early beta draw* och att alla får tillgång till betan framöver (utan att nämna Discord-bonusen eller lova datum).
- **Sidtitlar och sökmotorbeskrivningar:** Där *"beta draw"* nämns uppdateras texten till *"early beta draw"* för att ge samma bild i delningar och sökresultat.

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
- Inga ändringar i databas, serverfunktioner, lottberäkning eller design.
- Reglerna om att aldrig nämna den valbara Discord-bonusen på publika sidor eller i mejl, och att inte hitta på datum, bibehålls.
- Befintliga tester (`src/test/landing.test.tsx`, `src/test/beta-signup.test.tsx`) uppdateras så att textkontrollerna speglar de nya formuleringarna, och testsviten körs för att verifiera ändringarna.