# Qualifier le branchement OpenCode

## Pourquoi cette étape reste distincte

La version 2.0.15 a été rapportée précédemment par l'opérateur. La version installée aujourd'hui et le serveur réellement utilisé n'ont pas été observés pendant la construction de ces archives. Les documents officiels courants sont V2, mais leur contenu ne certifie pas rétrospectivement cette version.

La documentation indique qu'un serveur partagé possède la configuration, les permissions et l'exécution des outils. `--standalone` utilise un serveur privé. Une variable appliquée au client ne prouve donc pas qu'un serveur déjà lancé utilise le nouveau profil.

L'issue officielle 32825 décrit une divergence de `OPENCODE_CONFIG_DIR` : remplacement du répertoire global dans le moteur V2 au lieu du chargement additif historique. Il s'agit d'observations rapportées, pas d'un test réalisé ici. Ne pas recopier une recette V1 ni attribuer à un drapeau une isolation non observée.

## Travail suivant

1. Relever version CLI/serveur et aide native des diagnostics disponibles. Conserver la commande et son origine.
2. Exporter les agents courants dans **un fichier ordinaire avant parsing**. Le piping direct a déjà été observé tronqué sur l'installation de l'opérateur. Sur OpenCode v2.0.15, l'opérateur a aussi observé un tableau `[]`, puis 15 agents après avoir ouvert `opencode` dans le projet et relancé `opencode debug agents --log-level debug --print-logs`. La cause n'est pas isolée. Vérifier la présence des rôles attendus avant comparaison ; en cas de tableau vide, vérifier l'initialisation du contexte projet, sans redémarrage automatique ni modification des permissions.
3. Établir le mécanisme de chargement externe exact sur cette version, avec un projet synthétique sans setup local concurrent et un serveur privé. Aucun retrait du setup Athanase à ce stade.
4. Comparer les règles dans l'ordre, les modes, les modèles épinglés, les prompts et les sources de skills effectivement chargés. Inspecter les contributions globales/système et les agents supplémentaires.
5. Faire charger les skills par les rôles concernés et vérifier des lectures positives et des refus ciblés avec des fixtures factices. Ne jamais tester un refus destructif contre une vraie cible ; utiliser uniquement une opération sans effet et une ressource synthétique.
6. Tester la coexistence avec la configuration du projet et l'absence de fuite d'un profil à l'autre. Un deuxième projet synthétique suffit pour qualifier le mécanisme ; il ne valide pas ses futurs contrats applicatifs.
7. Préparer une migration réversible d'Athanase sur une copie de travail isolée. Qualifier les nouveaux chemins de ressources et de preuves. Le remplacement de la méthode importée par les gabarits génériques reste un delta à revoir.

## Comparateur disponible

Le comparateur accepte un tableau JSON d'agents avec `id`, `mode`, `permissions` (triplets V2) et, pour les rôles épinglés, `model` sous forme de chaîne `provider/model` ou de paire native V2 `{"providerID":"provider","id":"model"}`. La paire doit comporter exactement ces deux champs texte non vides, sans `/` dans le fournisseur. Les valeurs sont comparées sans modification ni fallback. Une forme inconnue, un modèle absent ou un fournisseur/modèle différent reste un échec explicite.

Après export natif selon l'aide effectivement disponible, l'opérateur peut lancer :

```bash
npm run ai-dev -- compare \
  --snapshot "$HOME/.local/share/ai-dev-workbench/projects/athanase-001/reference" \
  --runtime /chemin/prive/opencode-agents.json \
  --home "$HOME"
```

`--home` permet seulement de comparer les formes `~`/`$HOME` au chemin absolu pour `read`, `edit` et `external_directory`. Le comparateur ne développe pas les règles `glob`/`grep`, des variables arbitraires ou les commandes shell.

Une réussite indique `PROJECT_SUFFIX_MATCH`, jamais une qualification complète. Les préfixes supplémentaires sont comptés et empreintés ; les modèles hérités ne sont pas certifiés ; les sept identifiants natifs connus sont tolérés et signalés sans être approuvés. Un rôle additionnel inconnu, une séquence différente, un modèle épinglé absent/différent ou un JSON tronqué fait échouer le contrôle.

## Sources primaires consultées le 14 décembre 2026

- [Configuration](https://opencode.ai/docs/config/), [agents](https://opencode.ai/docs/agents/), [skills](https://opencode.ai/docs/skills/) et [permissions](https://opencode.ai/docs/permissions/).
- [CLI et serveur partagé](https://opencode.ai/docs/cli/).
- [Issue 32825 — OPENCODE_CONFIG_DIR](https://github.com/anomalyco/opencode/issues/32825).

Ces liens établissent le cadre actuel et les limites à examiner. Aucun binaire OpenCode, serveur ou modèle n'a été lancé dans la validation de cette version.
