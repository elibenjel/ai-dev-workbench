# Référence Athanase

Capture de **15 fichiers** de l'archive récente : configuration racine, huit définitions d'agents et six skills. Les octets de ces fichiers sont conservés dans `reference/source/`. L'application, ses données, ses ressources visuelles, ses secrets et son historique Git ne sont pas copiés.

Origine : [provenance.json](provenance.json). L'archive ne contient pas de `.git` ; aucun HEAD, commit ou état de l'index n'est attesté.

```bash
npm run ai-dev -- verify --snapshot adapters/athanase/reference
```

Résultat attendu pour la référence livrée : **216 règles globales, 819 règles de rôles, 1 035 occurrences, 434 triplets distincts**. Le catalogue conserve les 601 occurrences répétées dans les séquences.

Les modèles épinglés restent ceux de la source : `openai/gpt-6.2-sol` pour Investigator, Reviewer et test-contract-designer ; `openai/gpt-6.1-terra` pour test-writer. Les autres héritent de la session. Leur disponibilité et leur routage ne sont pas vérifiés ici.

La configuration contient déjà des chemins personnels de ressources, de traces et de secrets exclus. Ils sont conservés tels quels pour la comparaison ; ils ne sont ni visités ni relocalisés. Une capture réalisée sur la machine cible via `init` établira le profil local.

Ne pas démarrer OpenCode dans `reference/source/` : ce dossier est une référence partielle, sans les documents et le code du projet auxquels ses instructions renvoient.

## Méthode et nouvelle base

Les évolutions récentes du test-design, de la revue, du diagnostic et du workflow TDD sont présentes dans les fichiers importés. La politique de logs et les règles de preuve communes aux documents du projet ont aussi été utilisées pour écrire les gabarits génériques ; ces derniers sont une adaptation distincte et ne remplacent pas cette référence.

Les essais WB-01/WB-02 rapportés dans la conversation restent des preuves attribuées à leur version d'origine. Ils ne constituent pas une qualification native de cette nouvelle composition.
