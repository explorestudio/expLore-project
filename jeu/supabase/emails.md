# E-mails de Supabase (protéger / retrouver sa partie)

À régler une fois dans le tableau de bord Supabase. Le jeu demande un **code à
6 chiffres** : les e-mails doivent l'afficher (`{{ .Token }}`), sans lien.

## 1. Longueur du code

Authentication → **Sign In / Providers** → **Email** → « Email OTP Length » :
**6**. Enregistrer.

## 2. Modèles

Authentication → **Emails** → onglet **Templates**.

### « Change Email Address » (sert à « Protéger ma partie »)

Subject :

```
Ton code ExpLore : {{ .Token }}
```

Message body (onglet Source, tout remplacer) :

```html
<div style="font-family: Georgia, serif; max-width: 420px; margin: 0 auto; padding: 24px; color: #1a0f2e;">
  <p style="font-size: 22px; font-weight: bold; margin: 0 0 16px;">Exp<span style="color: #b8860b;">Lore</span></p>
  <p>Voici ton code pour protéger ta partie :</p>
  <p style="font-size: 32px; letter-spacing: 6px; font-weight: bold; margin: 16px 0;">{{ .Token }}</p>
  <p>Saisis-le dans le jeu. Il reste valable une heure.</p>
  <p style="color: #777; font-size: 13px; margin-top: 24px;">Tu n'as rien demandé ? Ignore simplement cet e-mail.</p>
  <hr style="border: none; border-top: 1px solid #ddd; margin: 24px 0;">
  <p style="color: #777; font-size: 13px;">Your code to protect your ExpLore game: <b>{{ .Token }}</b></p>
</div>
```

### « Magic Link » (sert à « Retrouver une partie »)

Subject :

```
Ton code ExpLore : {{ .Token }}
```

Message body :

```html
<div style="font-family: Georgia, serif; max-width: 420px; margin: 0 auto; padding: 24px; color: #1a0f2e;">
  <p style="font-size: 22px; font-weight: bold; margin: 0 0 16px;">Exp<span style="color: #b8860b;">Lore</span></p>
  <p>Voici ton code pour retrouver ta partie :</p>
  <p style="font-size: 32px; letter-spacing: 6px; font-weight: bold; margin: 16px 0;">{{ .Token }}</p>
  <p>Saisis-le dans le jeu. Il reste valable une heure.</p>
  <p style="color: #777; font-size: 13px; margin-top: 24px;">Tu n'as rien demandé ? Ignore simplement cet e-mail.</p>
  <hr style="border: none; border-top: 1px solid #ddd; margin: 24px 0;">
  <p style="color: #777; font-size: 13px;">Your code to recover your ExpLore game: <b>{{ .Token }}</b></p>
</div>
```

### « Confirm signup » (sert au tableau de bord, adresse encore sans compte)

Le jeu ne s'en sert jamais : il n'arrive que quand une adresse **nouvelle**
se connecte au tableau de bord (jeu/tableau-de-bord/), qui crée alors le
compte. Le modèle d'origine contient un lien, inutilisable : la page
attend un code.

Subject :

```
Ton code ExpLore : {{ .Token }}
```

Message body :

```html
<div style="font-family: Georgia, serif; max-width: 420px; margin: 0 auto; padding: 24px; color: #1a0f2e;">
  <p style="font-size: 22px; font-weight: bold; margin: 0 0 16px;">Exp<span style="color: #b8860b;">Lore</span></p>
  <p>Voici ton code pour te connecter au tableau de bord :</p>
  <p style="font-size: 32px; letter-spacing: 6px; font-weight: bold; margin: 16px 0;">{{ .Token }}</p>
  <p>Saisis-le sur la page. Il reste valable une heure.</p>
  <p style="color: #777; font-size: 13px; margin-top: 24px;">Tu n'as rien demandé ? Ignore simplement cet e-mail.</p>
</div>
```

Enregistrer chaque modèle (**Save changes**).

## À savoir

- En offre gratuite, sans service d'envoi branché, Supabase n'envoie que
  quelques e-mails par heure, et l'expéditeur est Supabase. Suffisant pour
  les tests ; avant le public, brancher un service d'envoi (Brevo, Resend).
