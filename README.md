# La Sape — marketplace de vêtements (Android, iOS, web)

- `server/` : API Node/TypeScript (Fastify) + PostgreSQL
- `app/` : application Expo (React Native), un seul code pour Android, iOS et web

## Essayer (démo, une seule commande)

Il faut seulement [Node.js 22 ou plus](https://nodejs.org) et Git. PostgreSQL est téléchargé automatiquement.

```bash
node demo.mjs
```

Puis ouvrir http://localhost:8081. Comptes (mot de passe `demo1234`) :

| Rôle | Téléphone |
|---|---|
| Admin (application séparée) | `+242060000001` |
| Vendeur | `+242060000002` |
| Client | `+242060000003` |
| Livreur | `+242060000004` |

L'application suit le mode clair ou sombre du téléphone (réglable dans Compte → Paramètres).
Les données de démo sont dans `server/.demo-v2` (supprimer le dossier pour repartir de zéro).
Photos d'exemple : voir [CREDITS.md](CREDITS.md).

Sur un téléphone : même Wi-Fi que l'ordinateur, puis scanner le QR code avec Expo Go.
Sous Windows, ne pas lancer le terminal « en administrateur » (PostgreSQL le refuse).
La démo est accessible sur le réseau local avec ces mots de passe connus : réseau de confiance uniquement.

## Démarrer (développement)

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

- Une application mobile (Android, iOS) pour client, vendeur et livreur (validé par l'administration)
- Administration séparée : page web `admin/`, servie par le serveur sur http://localhost:3000/back-office/
- Rôle choisi à l'inscription ; chaque rôle n'a que ses écrans (client : achat ; vendeur : tableau, commandes, articles ; livreur : courses), et l'API refuse le reste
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
