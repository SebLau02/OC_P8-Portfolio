---
slug: popote
title: Popote
tagline: Application de recettes qui compose la liste de courses à ma place
summary: >-
  Projet personnel né d'un besoin du quotidien : choisir quoi cuisiner et faire les courses sans y passer
  des heures. Application mobile Android avec planning de repas et liste de courses automatique par rayon,
  et une version de démonstration web.
type: Application mobile + démo web
status: Disponible sur Android
period: "Décembre 2026 → aujourd'hui"
role: Conception, design et développement complet
team: Projet personnel (seul)
featured: false
tags: [Projet perso, Mobile, React Native, Expo, TypeScript, Cloudflare]
stack:
  frontend: [React Native, Expo, Expo Router, React Native Web, TypeScript]
  mobile: [Expo SQLite, Expo SecureStore, Tâches en arrière-plan, APK Android]
  backend: [Next.js Route handlers]
  infra: [Cloudflare Workers, Cloudflare R2]
metrics:
  commits_perso: 15
  commits_total: 15
  premiere_contribution: 2026-12-07
  derniere_contribution: 2026-12-08
modules:
  - name: Trouver une idée
    description: "Un catalogue de recettes pour ne plus sécher devant la question du repas."
    features:
      - "Recherche par titre ou tag, filtre par ingrédients (tous ou au moins un)"
      - "Bouton « Au hasard » qui tire une recette parmi celles filtrées"
      - Quantités recalculées selon le nombre de portions
  - name: Planning et liste de courses
    description: "On choisit ses repas, la liste se construit toute seule."
    features:
      - Ingrédients identiques additionnés entre les recettes
      - Classement par rayon, dans l'ordre du parcours en magasin
      - Cases à cocher et ajout d'articles hors recette
  - name: Ses propres recettes
    description: "Création de recettes avec photo, sans compte à créer."
    features:
      - Seul le téléphone d'origine peut modifier ou supprimer une recette
      - Code PIN généré pour récupérer ses recettes sur un nouveau téléphone
  - name: Partage entre proches
    description: "Chacun profite des recettes des autres."
    features:
      - Sauvegarde automatique en ligne, uniquement quand quelque chose a changé
      - Utilisable sans connexion, synchronisation au retour du réseau
contributions:
  - "Conception complète : cahier des charges, maquettes, icône et architecture"
  - Application mobile en React Native / Expo avec base de données locale
  - API de sauvegarde et de partage hébergée sur Cloudflare (stockage R2)
  - Version web de démonstration à partir du même code
  - Génération et publication de l'APK Android
challenges:
  - Additionner des quantités d'ingrédients exprimées dans des unités différentes mais compatibles
  - Gérer les droits sur les recettes sans compte utilisateur, y compris lors d'un changement de téléphone
  - Partager les recettes sans base de données serveur, avec une application qui fonctionne hors ligne
  - Tirer une démo web du code mobile sans y embarquer la partie réservée au téléphone
links:
  site: https://popote.sebastienlau.fr/
  repo: https://github.com/SebLau02/popote
cover: projects/popote/01-catalogue.jpg
screenshots:
  - { src: "projects/popote/01-catalogue.jpg", alt: "Catalogue des recettes", caption: "Démo web : catalogue, filtres par ingrédients et tags", kind: capture }
  - { src: "projects/popote/02-fiche-recette.jpg", alt: "Fiche recette", caption: "Fiche recette : portions, ingrédients et préparation", kind: capture }
  - { src: "projects/popote/03-planning-et-courses.jpg", alt: "Planning et liste de courses", caption: "Planning et liste de courses classée par rayon", kind: capture }
  - { src: "projects/popote/04-recette-au-hasard.jpg", alt: "Recette au hasard", caption: "Recette au hasard, pour les jours sans idée", kind: capture }
  - { src: "projects/popote/05-mobile-decouvrir.jpg", alt: "Maquettes mobile : découvrir", caption: "Maquettes mobile : catalogue, recette au hasard et fiche", kind: maquette }
  - { src: "projects/popote/06-mobile-courses.jpg", alt: "Maquettes mobile : courses", caption: "Maquettes mobile : planning, liste de courses et ajout d'article", kind: maquette }
  - { src: "projects/popote/07-mobile-creer.jpg", alt: "Maquettes mobile : création", caption: "Maquettes mobile : création, code PIN et recette en lecture seule", kind: maquette }
  - { src: "projects/popote/08-mobile-reglages.jpg", alt: "Maquettes mobile : réglages", caption: "Maquettes mobile : paramètres, récupération et thème sombre", kind: maquette }
---

## Présentation
Faire les courses a toujours été une galère pour moi : chercher quoi prendre, manquer d'idées de recettes, recommencer chaque semaine. J'ai créé Popote pour me simplifier la vie. Je choisis mes repas, l'application prépare la liste de courses, triée par rayon, et il ne reste qu'à cocher en magasin.

## Essayer Popote
La **version de démonstration web** permet de parcourir des recettes, de composer un planning et de voir la liste de courses se construire, avec des données fictives. La version complète, avec création de recettes et sauvegarde, est disponible sur **Android uniquement** : [télécharger l'APK sur GitHub](https://github.com/SebLau02/popote/releases/latest).

## Mon rôle
Seul sur le projet, du besoin à la livraison : conception, design, application mobile, démo web et serveur.
