# Future Life — 2150

Simulation de vie en 3D dans le navigateur. Première version jouable.

## Lancer

```powershell
node future-life/serve.mjs
```

Puis ouvrir http://localhost:5600. Il faut une connexion Internet (la bibliothèque 3D Three.js est chargée depuis jsDelivr).

Tests des règles : `node --test future-life/test/sim.test.mjs`

## Commandes

| Touche | Action |
|---|---|
| ZQSD / WASD / flèches | Marcher, conduire |
| Maj | Courir |
| Glisser la souris | Tourner la caméra |
| E | Interagir |
| B | Aménager son logement (à l’intérieur) |
| F | Monter ou descendre de voiture |
| Espace | Frein |
| V | Première / troisième personne |
| P | Smartphone |

## Pour bien démarrer

1. Postuler chez NovaCorp (accueil RH), puis travailler au bureau entre 8 h et 11 h.
2. Chez Hyper Néon : prendre un panier, remplir aux rayons, payer à la caisse.
3. Rentrer et ouvrir le réfrigérateur : les courses s'y rangent. La cuisinière combine des ingrédients.
4. Surveiller le loyer (320 cr tous les 7 jours) et la batterie de la voiture.

## Logement et meubles

- **Se loger** : application « Logement » du smartphone, ou E devant la porte fermée d’un logement. Trois adresses : Résidence Skyline, Loft Aurora, Villa Zénith. On peut louer, acheter comptant ou à crédit, déménager et revendre.
- **Aménager** (B chez soi) : cliquer sur un meuble pour le prendre, le déplacer à la souris ou au clavier, R pour le tourner (quarts de tour), cliquer pour le poser. Vert = possible, rouge = impossible.
- Le catalogue vend des meubles, dont des versions haut de gamme plus efficaces. La décoration augmente le confort, qui remonte le bonheur à la maison.
- Peinture des murs et revêtements de sol. E près d’une fenêtre ouvre ou ferme les volets.

## Relations

- 16 habitants adultes, chacun avec un tempérament, des goûts, une humeur du jour, un emploi du temps et un projet.
- E près de quelqu’un : discuter, complimenter, plaisanter, offrir un cadeau, rendre service, flirter.
- Amitié, puis couple, puis mariage (bague et cérémonie). La personne épousée vient vivre chez vous et participe aux frais.
- Chez vous : inviter un ami, regarder un film ou manger ensemble. Depuis l’application Contacts : appeler, retrouver, organiser une soirée.
- Une relation négligée se dégrade, et les rumeurs sur vos flirts circulent.

## Métiers et entreprise

- Huit métiers : employé de bureau, développeur, ingénieur, médecin, policier, chauffeur, commerçant, restaurateur. Quatre paliers de promotion chacun.
- Application « Emploi » : offres, entretien, formations (depuis chez soi). Certains métiers exigent un diplôme.
- Il faut se rendre sur place à l’heure. Chauffeur et policier travaillent sur le terrain, en suivant le repère jaune.
- Changer de métier conserve l’ancienneté acquise.
- Application « Entreprise » ou Incubateur : créer un café, une boutique ou un studio, recruter, fixer les tarifs, faire de la publicité. Le bilan tombe à minuit ; diriger la journée soi-même aide.

La partie est sauvegardée automatiquement dans le navigateur.

## Organisation

| Fichier | Rôle |
|---|---|
| `src/data.js` | Produits, métiers, voitures, prix, horaires |
| `src/sim.js` | Règles (temps, besoins, argent, travail), sans 3D |
| `src/world.js` | Ville et intérieurs |
| `src/home.js`, `src/build.js`, `src/realty.js` | Mobilier, mode aménagement, agence immobilière |
| `src/actions.js` | Effet de chaque point d'interaction |
| `src/city-life.js` | Habitants et circulation |
| `src/social.js`, `src/social-ui.js` | Règles des relations et menus |
| `src/careers-data.js`, `src/jobs.js`, `src/work-ui.js` | Métiers, formations, missions, entreprise |
| `src/phone.js` | Applications du smartphone |
| `src/ui.js`, `src/sky.js`, `src/kit.js` | Interface, jour/nuit et météo, modèles 3D |
| `src/main.js` | Boucle de jeu, déplacements, caméra |

## Pas encore fait

- Rotation libre des meubles (seulement par quarts de tour), réparations et travaux d’agrandissement.
- Réseaux sociaux, enfants, relations des habitants entre eux.
- Personnalisation et réparation des véhicules, transports en commun.
- Réseaux sociaux, boutique en ligne.
- Son, modèles 3D détaillés.
