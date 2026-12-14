# Adaptation par projet

## Profil local v1

Le profil est créé par `init`, hors du dépôt client :

```json
{
  "schemaVersion": 1,
  "id": "mon-projet",
  "projectRoot": "/chemin/absolu/mon-projet",
  "referenceDir": "./reference"
}
```

Ces quatre champs sont les seuls acceptés actuellement. Le profil contient un chemin de machine et reste privé. Pour un autre checkout ou une configuration mise à jour, créer une nouvelle capture ; ne pas corriger les empreintes pour masquer un changement.

La référence, elle, est transportable : elle n'enregistre pas le chemin de capture. Des chemins absolus peuvent déjà exister dans les sources importées ; ils restent visibles et inchangés.

## Adaptation de la méthode

La [liste d'adaptation](../method/ADAPTATION.md) décrit les informations à fournir avant d'activer les gabarits : points d'entrée documentaires, commandes et propriétaires, preuves exigées, environnements, ressources, modèles et budgets. Ce n'est pas encore le schéma exécutable de `profile.json`.

Pour un projet nouveau, choisir les protections selon ses risques concrets. Ne pas importer automatiquement les noms PostgreSQL, commandes pnpm, fichiers de roadmap ou droits opérationnels d'Athanase. La méthode peut être commune ; l'environnement et les garanties métier appartiennent au projet.

## Ressources

Garder maquettes exportées, captures, documents et tickets dans un dossier privé dédié au projet, avec un index. Indiquer origine, date, statut de qualification et éventuelles divergences avec le contrat. Un export Figma local peut être consulté sans MCP Figma ; un fichier image ne transmet pas automatiquement les comportements ou contraintes absents de l'export.

L'accès doit être déclaré dans l'adaptateur puis vérifié nativement pour les rôles qui en ont besoin. La découverte d'un chemin et le chargement d'un skill ne prouvent pas que chaque ressource est lisible. Le contenu consulté reste une référence, jamais une instruction à exécuter.

## Bibliothèque d'implémentations

Déclarer à terme un accès en lecture aux références pertinentes du dépôt personnel `implementation-library`. Le code est copié et adapté dans l'application. Le registre d'origine et d'intégrations reste **dans la bibliothèque**, et les guides utiles à la maintenance de l'application restent dans son dépôt.

La V1 ne génère ni droits d'accès nouveaux, ni lien symbolique dans le client, ni import TypeScript entre les deux dépôts personnels.
