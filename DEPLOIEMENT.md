# Déploiement sur Cloudflare Workers

Le site est un Next 16 (rendu statique, SSG) exécuté sur **Cloudflare Workers** via
**OpenNext** (`@opennextjs/cloudflare`). Pas de base de données. Seule partie dynamique :
l'API de l'application Popote (`app/api/popote`, voir plus bas).

## Déployer

Le déploiement est **manuel** : un push ne lance que les vérifications (`ci.yml`).

```bash
pnpm typecheck && pnpm build   # en local avant de pousser
git push                       # sur main : lance CI (typecheck + build)
pnpm deploy:prod               # = gh workflow run deploy.yml + gh run watch
```

Sans GitHub CLI : repo › Actions › Deploy › Run workflow › `main`.
Dépannage hors GitHub : `pnpm wrangler login` puis `pnpm run deploy`
(attention : `pnpm deploy` sans `run` est une commande pnpm intégrée).

## À configurer une seule fois

**Secrets GitHub Actions** (Settings › Secrets and variables › Actions) :
- `CLOUDFLARE_API_TOKEN` : modèle « Edit Cloudflare Workers »
- `CLOUDFLARE_ACCOUNT_ID`

**Variables GitHub Actions** (même écran, onglet Variables) :
- `NEXT_PUBLIC_SITE_URL` : URL publique, sans slash final (`https://sebastienlau.fr`).
  Alimente le sitemap, les URLs canoniques, Open Graph et le JSON-LD.
- `NEXT_PUBLIC_STATUS` : `recherche` (par défaut) ou `en-poste`.

> Ces `NEXT_PUBLIC_*` sont lues **au build** : pour changer de statut ou de domaine,
> modifier la variable puis relancer le déploiement.

**Domaine personnalisé** : `sebastienlau.fr` est déclaré dans `routes` (`wrangler.jsonc`).
La zone doit être **Active** dans le compte Cloudflare avant le premier déploiement ;
le DNS et le certificat sont créés automatiquement.

## API Popote

- Stockage : bucket R2 privé `popote` (binding `POPOTE_BUCKET`).
- Clé commune aux téléphones : secret `POPOTE_API_TOKEN`, posé une fois avec
  `pnpm wrangler secret put POPOTE_API_TOKEN` (en local : `.dev.vars`). Même valeur que
  `EXPO_PUBLIC_API_TOKEN` dans l'application.

**Code oublié (transfert manuel d'une recette).** L'e-mail donne le nouvel identifiant
de téléphone et l'identifiant de la recette. L'ancien identifiant est le `ownerDeviceId`
de cette recette dans le fichier qui la contient.

```bash
pnpm wrangler r2 object get popote/devices/<ancien>.json --remote --file transfert.json
# dans transfert.json : remplacer le ownerDeviceId de cette recette par le nouveau
pnpm wrangler r2 object put popote/devices/<ancien>.json --remote --file transfert.json
rm transfert.json
```

La recette passe au nouveau téléphone à sa prochaine ouverture de l'application.

## Contraintes Workers à respecter

- Un Worker n'est pas Node : pas de `fs` à l'exécution (les fiches `content/projects`
  sont lues **au build**), pas de binaire natif, 3 Mo max (gzip) sur l'offre gratuite.
- Pas de `proxy.ts` / middleware (runtime Node non supporté par OpenNext).
- Ne jamais activer `enableCacheInterception` (boucle de prefetch avec Next 16).
- Images : `images.unoptimized` (pas d'optimisation Cloudflare) → garder les visuels
  raisonnables (≈ 100–300 Ko).

## Tester comme en prod

```bash
pnpm preview   # build OpenNext + exécution dans le runtime Workers (local)
```

`next dev` / `next start` ne reproduisent pas le comportement d'OpenNext.
