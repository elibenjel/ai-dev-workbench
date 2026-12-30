# Décision de qualification — approche B

Décision du propriétaire : privilégier une méthode personnelle portable et
simple, avec les permissions natives d'OpenCode et leurs limites documentées.
Ce document prévaut sur les exigences de qualification antérieures qui
imposeraient un confinement renforcé avant l'utilisation personnelle.

## WB-03B.2e / WB-03B.2f

Les six campagnes comparatives initiales sont terminées selon les résultats
rapportés par le propriétaire. Les permissions directes testées sont conservées.
Sous 2.5.1, execute:deny retire execute mais expose 14 outils supplémentaires.
La politique tool.use / read:* / deny a refusé la lecture synthétique.
La politique tool.use / execute:* / deny n'a pas empêché une requête HTTP
synthétique effective. Ne pas présenter ces politiques comme un confinement.
La qualification de sécurité forte reste INCOMPLETE ; ce n'est plus un
prérequis de l'usage personnel supervisé. WB-03B.2f est clôturé par acceptation
de ces limites, non par certification de sécurité.

## Suite fonctionnelle

1. Vérifier le setup historique Athanase inchangé sous 2.5.1, puis les modèles réels.
2. Préparer séparément l'adoption du moteur et un retour arrière.
3. Reprendre WB-03C puis WB-03D ; laboratoire facultatif, tests proportionnés.

Pas de modification des droits actifs, de simplification des permissions
Athanase ni de migration vers le Workbench dans ce lot. Pas de confinement
personnalisé sans besoin concret. Le propriétaire conserve commits et activation.

## Application à NIA Santé — 30 décembre 2026

Le porteur accepte explicitement les limites de confinement pour son usage local
supervisé, y compris avec secrets déchiffrés, sous réserve des refus directs et
des obligations de confidentialité de l’équipe. Cette décision ne vaut pas
autorisation de transmettre des secrets ou données de santé. Le porteur a
confirmé séparément l’accord de l’équipe pour la substitution des agents
Claude par les agents OpenCode du profil en livraison. Les preuves, conditions
et limites propres à NIA, dont la simulation de livraison tier 2, sont
consignées dans [son README d’adaptation](../adapters/nia-sante/README.md).
