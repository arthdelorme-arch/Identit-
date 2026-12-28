# Maquette PWA — Identité numérique

Page mobile inspirée de la maquette InDesign. Les boutons d’en-tête affichent des panneaux d’information ; ils ne sont pas reliés à un compte ou à un service officiel. Le visuel de carte est une image de référence et ne constitue pas un document d’identité fonctionnel. L’ajout de carte enregistre une image dans IndexedDB sur l’appareil, sans envoi à un serveur. Sa suppression est locale. La lecture QR dépend de la disponibilité de `BarcodeDetector`, de la caméra, des autorisations et d’un contexte sécurisé.

Au sommet de la page, tirer le contenu vers le bas puis relâcher pour l’actualiser. Le contenu est rechargé depuis le réseau ou, hors ligne, depuis le cache déjà installé.

## Essayer sur cet ordinateur

Dans un terminal, ouvrir ce dossier puis exécuter :

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Ouvrir http://localhost:8000/ dans un navigateur. Laisser le serveur ouvert. Une URL `file://` ne permet pas de tester correctement le service worker. Pour arrêter le serveur, faire Ctrl+C dans le terminal.

## Installer sur iPhone

Publier **l’ensemble du dossier** sur un hébergement HTTPS, ouvrir son URL dans Safari, puis utiliser Partager → Sur l’écran d’accueil. Ouvrir l’app depuis l’écran d’accueil une première fois avec une connexion, attendre le chargement complet, puis essayer en mode avion. Le cache et les images stockées peuvent être supprimés par iOS ; conservez les originaux ailleurs. Le serveur local en `127.0.0.1` n’est accessible que depuis l’ordinateur et ne suffit pas pour l’iPhone.

Pour modifier les fichiers après une mise en ligne, changer la version `identite-maquette-v9` dans `sw.js` afin d’actualiser le cache.

## Police

Les fichiers Marianne sont inclus pour reproduire la maquette. Leur utilisation est réservée à l’État et aux organismes autorisés ; vérifier les droits applicables avant toute diffusion. Les autres visuels proviennent de la maquette fournie ou ont été redessinés pour ce projet.

## Publication sur GitHub Pages

Créer un dépôt dédié. Importer à sa racine tous les fichiers de ce dossier, puis dans **Settings → Pages**, choisir **Deploy from a branch**, la branche `main` et le dossier `/ (root)`. L’adresse sera de la forme `https://UTILISATEUR.github.io/NOM-DU-DEPOT/`. Ouvrir cette adresse sur iPhone dans Safari et l’ajouter à l’écran d’accueil.

Un site GitHub Pages ordinaire est public, même si certains abonnements permettent de le publier depuis un dépôt privé. Tous les fichiers du site sont accessibles aux visiteurs : ne pas inclure de documents personnels dans le dépôt. Les images ajoutées après installation sont enregistrées localement par cette version ; la maquette ne fournit pas de protection adaptée aux documents sensibles. Vérifier également les droits d’utilisation des éléments graphiques et de la police avant publication.


La carte « Aperçu non disponible » ouvre maintenant un écran de maintenance hors ligne, avec un lien Retour vers l’accueil.


La carte d’identité affichée sur l’accueil est exportée depuis la maquette InDesign.
