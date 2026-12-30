# Feuille de route

## WB-03B.1 — socle livré

- Dépôt TypeScript/Node, installation reproductible et tests hors ligne.
- Capture de la couche de configuration d'un projet, profil local extérieur et référence intègre.
- Factorisation exacte des permissions et composition contrôlée.
- Comparateur d'export natif aux limites explicites.
- Gabarits de méthode génériques, avec les évolutions récentes sur les tests et les logs.
- Référence Athanase récente et second projet synthétique.

## WB-03B.2 — qualification de l'intégration

Établir version, couches actives et chargement d'un dossier externe avec un serveur privé ; qualifier skills, modèles, ordre des règles et refus sur un projet synthétique. Le travail de cette étape détermine l'interface du lanceur ; ne pas la figer depuis une hypothèse sur une variable d'environnement.

- **WB-03B.2a** — chargement externe séquentiel observé (OpenCode 2.0.15), [résultats rapportés](NATIVE-QUALIFICATION-RESULTS.md) ; qualification complète INCOMPLETE.
- **WB-03B.2b** — [campagne des outils directs et du fournisseur simulé](NATIVE-BEHAVIOR-RESULTS.md) terminée sur son périmètre ; risques résiduels (execute, réseau, modèles réels et autres effets) à qualifier avant activation.
- **WB-03B.2c** — [coexistence des inventaires, sessions, inférences et couches](NATIVE-COEXISTENCE-RESULTS.md) observée sur fixtures ; laboratoire autonome dans `lab/opencode/`. Les collisions locales et la neutralisation d’un refus externe interdisent de présumer une politique effective à partir du seul profil externe.
- **WB-03B.2d à WB-03B.2f** — campagnes comparatives terminées selon les résultats rapportés ; limitations acceptées dans [QUALIFICATION-ACCEPTANCE](QUALIFICATION-ACCEPTANCE.md). OpenCode 2.5.1 adopté et setup historique Athanase validé en usage réel sur le périmètre testé. Le laboratoire reste facultatif.

## WB-03C — méthode portable active

- **WB-03C.1** — profil minimal pour un projet neuf : [contrat d'adaptation](PROJECT-ADAPTER.md), sans modification du profil de capture v1.
- **WB-03C.2** — composer les gabarits génériques avec les paramètres natifs explicites du projet ; préserver les droits et les responsabilités, rendre les politiques lisibles. Contrôles ciblés et essai natif simple.
- **WB-03C.3** — contexte permanent ChatGPT générique dans `method/chatgpt/DEFAULT-PROMPT.md`, livré. Aucun registre d'état obligatoire.
- **WB-03C.4** — utilisation sur Implementation Library : composition, démarrage et consultation des sources Athanase rapportés réussis. Chargement explicite du skill non attesté.

Ne pas factoriser les permissions historiques ni ajouter un schéma exhaustif avant un besoin concret.

## WB-03D — utilisation quotidienne

Lanceur `bin/wb` utilisé sur Athanase, Implementation Library et NIA Santé ; voir [usage](LAUNCHER.md). Migration Athanase et simplification des permissions exercées selon les retours du porteur. `bin/wbzip` et son export spécialisé NIA validés localement.

- NIA Santé : qualification fonctionnelle et première mission consultative réelle terminées le 30 décembre 2026, limites résiduelles acceptées pour l’usage local supervisé. Voir [profil et résultats](../adapters/nia-sante/README.md#qualification-et-adoption--30-décembre-2026). Parcours de livraison tier 2 exercé le même jour sur un lot historique : six passes, consolidation et refus natif du rapport bloquant, sans modification de permissions. Première implémentation et livraison réelles à exercer sur un lot légitime selon les règles de l’équipe ; voir les limites de la simulation dans le README d’adaptation.
- Faire évoluer les profils et la méthode sur les besoins constatés ; aucune nouvelle campagne générale de qualification prévue.

## Connexion à l'Implementation Library

Ajouter la consultation de références lorsque les applications destinataires en ont besoin, sans registre obligatoire. Aucun gestionnaire de paquets privé pour les applications et aucune synchronisation automatique des copies intégrées.

## Hors besoin actuel

Pas de serveur Workbench, base de données, interface web, index vectoriel, système de plugins ou plateforme de publication. Les ajouter seulement si un usage concret le justifie.
