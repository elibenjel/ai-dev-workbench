---
name: mission-resume
description: Resume interrupted work with exact source references, existing evidence, unchanged budgets and a concrete next action; do not restart a completed stage.
---

# Mission resume

Load when an actual or imminent context/step interruption requires a resumable handoff, or after a restart/compaction before continuing interrupted work. Routine intact-session handoffs do not require this skill. If loading fails, report the actual failure and pause the dependent continuation; never bypass a denial. If tools are no longer available, report the state and exact next action without claiming a skill load. No new authority, budget, contract or approval follows from resumption.

### Reprise autonome après une interruption récupérable

Si un sous-agent atteint une limite de contexte/étapes et que parent, outils et autorisations restent disponibles, reprendre avec le même rôle et modèle prévu : contrat exact, état/gels, changements présents, preuves utiles et prochaine capacité concrète. Pas de nouveau contrat, cadrage général ou revue FULL pour un changement de session. Une revue interrompue reprend ses findings sans verdict inventé.

Vérifier le delta utile, y compris les nouveaux fichiers, puis reprendre. Une preuve ou un travail terminé constitue un progrès ; répéter inventaire, hashes ou renommage de checkpoint n'en constitue pas. Conserver les limites et consommations de diagnostic, de non-progrès et de réparation après revue sur la mission logique ; une nouvelle invocation ne les remet pas à zéro. Ne pas réenvoyer le même prompt global à un agent épuisé.

Un runtime indisponible, quota réellement atteint, refus d’opération interdit ou absence de commande autorisée, cible dangereuse, contrat indispensable perdu ou nouvel arbitrage impose un arrêt explicite. Distinguer limite rapportée et erreur observée. Livrer l'état et la prochaine action exacte, jamais une promesse d'exécution future sans outil disponible.

## Child handoff and role ownership

**Recoverable interruption:** before an actual context/step limit, return the exact artifact/contract references, files and observed changes (including untracked), current stage/freeze, proofs, and one concrete next action with only its necessary sources. Distinguish a reported limit from a runtime error actually observed. Do not call incomplete work delivered or restart the design on resumption. `workflow`/`tdd-workflow` own continuation under `docs/DOCUMENTATION.md`; you gain no delegation or additional write permission. Review/investigation resumes keep the original scope and open findings; a new review invocation caused by an incomplete report is not a new FULL review of work already examined.

Only the orchestrator may maintain the current private checkpoint; only its authorized designer may complete an existing draft contract. Keep the original review mode and finding register; incomplete review is not a verdict. Preserve the parent’s permanent limit of two consecutive continuation handoffs without concrete progress, counted in the existing allowance, not an extra budget. An explicit owner pause remains binding. Do not delegate or write a checkpoint from a child role. For the exact artifact paths and ownership use `docs/DOCUMENTATION.md` (Sources persistantes).
