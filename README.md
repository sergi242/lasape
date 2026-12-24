# La Sape — marketplace de vêtements (Android, iOS, web)

- `server/` : API Node/TypeScript (Fastify) + PostgreSQL
- `app/` : application Expo (React Native), un seul code pour Android, iOS et web

## Démarrer

API (Node 22 et PostgreSQL requis) :

```bash
cd server
npm install
cp .env.example .env   # renseigner DATABASE_URL, JWT_SECRET, ADMIN_PHONE, ADMIN_PASSWORD
npm run dev
```

Application :

```bash
cd app
npm install
cp .env.example .env   # sur un vrai téléphone : adresse IP de l'ordinateur à la place de localhost
npx expo start         # « w » pour le web, QR code pour le téléphone
```

Tests de l'API (base `lasape_test`, **effacée à chaque lancement**) :

```bash
cd server
npm test
```

## Ce qui est fait

- Comptes client, vendeur, livreur (validé par l'admin), administrateur
- Vendeur : articles avec photos, catégorie, tailles, couleurs, stock ; commandes à préparer ; gains
- Client : recherche, catégories, tri, favoris, panier, commande, paiement MoMo, suivi, avis
- Livreur : courses disponibles, acceptation, collecte, livraison confirmée par code à 6 chiffres
- Stock réservé à la commande, libéré après 30 minutes sans paiement

## Paiement MoMo

`MOMO_MODE=mock` simule les paiements (un numéro finissant par `0000` échoue).
Pour MTN : créer un compte sur momodeveloper.mtn.com, puis `MOMO_MODE=mtn` avec les clés.
L'appel à l'API MTN n'a pas été testé contre le serveur MTN.

## Pas encore fait

- Reversement automatique aux vendeurs et livreurs (API Disbursement), remboursements
- Annulation d'une commande payée, retours, litiges
- Airtel Money, Orange Money
- Notifications push, chat, codes promo, géolocalisation du livreur
- Vérification du numéro par SMS, mot de passe oublié
- Modération des articles et vendeurs (l'API permet à l'admin de retirer un article, sans écran)
- Publication sur Play Store / App Store
- En production : HTTPS, stockage des images hors du serveur, sauvegardes
