# Contexte pour poursuivre le Workbench

Objectif : méthode personnelle portable, compatible avec des projets repris par d'autres développeurs. Le Workbench reste extérieur aux dépôts clients. Les décisions collectives, exigences métier et procédures indispensables à leur maintenance restent dans ces dépôts.

Socle convenu : TypeScript et Node, sauf nécessité exceptionnelle démontrée. Deux dépôts personnels privés : `ai-dev-workbench` et `implementation-library`. La bibliothèque sert à copier et adapter du code, sans paquet privé requis par les applications. Son registre d'intégrations reste dans son propre dépôt.

WB-03B.1 fournit un CLI de capture/parité statique et les gabarits de méthode. Le README, la feuille de route et la validation sont les sources d'état. Il n'y a pas de lanceur OpenCode actif ni de migration Athanase. WB-03B.2a a établi le chargement externe séquentiel ; WB-03B.2b a établi plusieurs comportements natifs directs sur fixtures (voir la feuille de route et les rapports). WB-03B.2c a établi la coexistence des inventaires, sessions et inférences synthétiques, puis les collisions locales/externes (voir `docs/NATIVE-COEXISTENCE-RESULTS.md`). Un refus externe devient allow en mixte ; ne pas présumer que le profil externe impose ses garanties. Les scripts autonomes sont dans `lab/opencode/` (15 tests distincts réussis au fil des campagnes rapportées). La qualification globale reste INCOMPLETE. Reprendre par WB-03B.2d proposé : appels indirects `execute`, réseau, confinement, modèles réels/hérités, revue avant activation. Ne pas rejouer les acquis ni modifier la politique active ; toute activation nécessite des garanties effectives et une décision distincte.

Conserver les apports récents : preuves proportionnées et atteignables, requalification sans réduction silencieuse des garanties, propriétaire des tests en TDD, revue indépendante, reprise sans remise à zéro, logs utiles aux opérateurs autorisés et erreurs publiques minimales.

Travailler par lots utiles et vérifiables. Donner des patches/documents/archives concrets quand autorisé, sans approbation par détail déjà couvert. Ne pas demander une campagne PostgreSQL ou applicative pour une modification de méthode hors ligne. Distinguer preuves exécutées, rapports d'autres acteurs, qualification native et acceptation humaine.

Ne jamais demander aux agents de modifier silencieusement leur politique active pour se débloquer. Développer une candidate depuis un contexte stable, puis comparer, revoir et activer séparément.
