// Dated public project facts only. See PR / Actions IDs and pinned main SHA.
export const snapshot = {
 "seenAt": "2026-12-14T14:35:00Z",
 "registerDate": "2026-12-02T20:24:30.762476+00:00",
 "sha": "4e09043cecda5003986c6db71d16b0b2f3447b30",
 "streams": [
  [
   "launch-controls-20261010",
   "GC-LAUNCH-CONTROLS-01: Technische Sicherheit + Datenschutz/Recht/faire Bedienung",
   "integrated",
   "GC · Automatisierung & Integration",
   "Security work preserved only as local checkpoint; platform/export stops retained. PrivacyPR191 checked; separate integration workstream awaits actual CombinedCI/qualified integration order, no merge/deploy here."
  ],
  [
   "web-app",
   "Website / gemeinsamer App-Webstand",
   "staging_deployed",
   "",
   "BugOps im Staging als Admin praktisch abnehmen: technischen Testfehler melden bzw. vorhandenen Staging-Incident nutzen und Problem melden → Incident → Administration-Badge → BugOps-Ansicht → Lifecycle prüfen. Danach read-only Investigator und sichere Guardian-Brücke bauen."
  ],
  [
   "crew-assistant",
   "Crew Assistant Core",
   "staging_deployed",
   "",
   "Coco/Remy einschließlich KI-Fallback praktisch testen."
  ],
  [
   "contextual-crew-assistants-v2",
   "contextual-crew-assistants-v2",
   "staging_deployed",
   "",
   "Coco-Position, Remy-Formularfüllung, Sprechpausen und KI-Fallback im aktuellen Preview prüfen."
  ],
  [
   "remy-structured-telemetry-v1",
   "Remy Struktur / Telemetrie",
   "staging_deployed",
   "",
   "Echtes Beispiel prüfen, bewusste Feldkorrektur auslösen und Admin-Statistik auf eingehende Signale testen."
  ],
  [
   "emmi-whole-test-revision",
   "Emmi / ganzen Test überarbeiten",
   "staging_deployed",
   "",
   "Emmi im Editor mit echtem Überarbeitungswunsch testen."
  ],
  [
   "tutorial-choice-replay-v1",
   "Tutorial Choice / Replay",
   "staging_deployed",
   "",
   "Profilspeicherung, Abbruch und Replay praktisch prüfen."
  ],
  [
   "freetext-review",
   "Freitext-Prüfhilfe",
   "ci_green",
   "",
   "Rules/Emulator gegen aktuellen Standard prüfen und danach kontrolliert integrieren."
  ],
  [
   "telemetry",
   "Generische Telemetrie / Produktdiagnose",
   "ci_green",
   "",
   "Generische Telemetrie weiterhin separat behandeln; Remy-Metriken nicht mit diesem älteren Workstream verwechseln."
  ],
  [
   "games-escape",
   "Games / Escape Room",
   "ci_green",
   "",
   "Isolierten Preview auf Desktop/iPad abnehmen; PR27-Inhaltsvergleich separat abschließen. Kein neuer Deploy zur Wiederholung des bereits erfolgreichen Versuchs; kein normales Web-Staging oder Production belegt."
  ],
  [
   "security",
   "security",
   "staging_deployed",
   "",
   "Broader security gates remain separate; publishing/audio-start defect resolved with live positive and negative checks."
  ],
  [
   "ios-design",
   "GC-IOS-02",
   "ci_green",
   "",
   "0.1.6 nach Apple-Verarbeitung am iPad bestätigen; nativen Build und geladenen Web-SHA gemeinsam für Abnahme erfassen."
  ],
  [
   "design-dashboard-v1",
   "design-dashboard-v1",
   "integrated",
   "",
   "Gemeinsam mit dem aktuellen Staging-Batch visuell abnehmen."
  ],
  [
   "quality-routing-contract-v1",
   "KI-Qualitäts-/Sprachvertrag",
   "ci_green",
   "",
   "PR #25 prüfen; vorhandenen Crew-Patchpfad anbinden und fachlich geprüftes Pilot-Evaluationsset erstellen. Echte Runtime-Freigabe bleibt gesondert."
  ],
  [
   "ai-orchestration-v1",
   "Automatische KI-Auswahl / Kosten",
   "ci_green",
   "",
   "Provider-/Kostenintegration prüfen; vorhandenen begrenzten Textjob mit fachlichem Referenzset anschließen. Admin-Proxy und Mount fehlen noch."
  ],
  [
   "escape-tutor-cost-guards",
   "Escape Tutor Kosten-/Fallback-Guards",
   "integrated",
   "",
   "Runtime cost-guard scope already implemented and tested in successful Escape preview; no reimplementation. PR27 dedicated workflow/handoff not included, so do not claim whole PR merged. Games device acceptance remains under GC-GAMES-01."
  ],
  [
   "ai-gateway-staging-cicd",
   "GC-AI-GATEWAY-03",
   "ci_green",
   "",
   "Cloud Run Traffic-Metadaten sicher prüfen: Checker verlangt untagged 100%-Revision. Vorhandene Tags/Traffic-Aufteilung nachvollziehen; Schutz nicht blind entfernen. Automatisches Routing und Functions-Pilot weiter separat offen."
  ],
  [
   "guardian-execution-v2",
   "Autonome Auftrag-PR-Review-Integration-Staging-Kette",
   "integrated",
   "",
   "Dedizierte Secrets/Flags sicher einrichten, danach genau einen aktuellen Web-Pilot aufnehmen und echten E2E-Lauf prüfen."
  ],
  [
   "design-startscreen-v1",
   "Öffentlicher GradeCrew Startscreen",
   "staging_deployed",
   "",
   "Martin prüft neue Homepage auf gradecrew.de am eigenen Gerät; automatische Erzeugung aller Demo-Widgets separat anbinden."
  ],
  [
   "guardian-budget-pilot-v1",
   "Kleines Guardian-Kostenprofil und vorbereiteter E2E-Pilot",
   "integrated",
   "",
   "Securely set three dedicated API keys and flags, then admit prepared small web pilot; E2E not yet verified."
  ],
  [
   "actions-cost-policy-20261004",
   "Actions-Kosten / bewusste Preview-Meilensteine",
   "integrated",
   "",
   "Manuellen Amazonas-Preview nur beim nächsten angeforderten Meilenstein; neue Minuten messen. Guardian-Pilot erfordert gesonderten aktuellen Quellvertrag."
  ],
  [
   "audio-masterpiece-v2",
   "Audio Masterpiece V2 / Hör- und Lösungsaudio",
   "staging_deployed",
   "",
   "Audio V2 im Staging praktisch abnehmen: Test mit 3 Höraufgaben + 2 Audio-Lösungen erzeugen, Editor/Regeneration prüfen, Schülerweg ohne vorzeitige Lösung testen, danach Test beenden und Lösungsaudio kontrolliert freigeben."
  ],
  [
   "emmi-answer-audio-feedback-20261027",
   "GC-AUDIO-01",
   "production",
   "",
   "Martin checks one existing answer audio with a short speech-delivery hint on gradecrew.de and listens to the regenerated clip; real iPhone/iPad acceptance remains open."
  ],
  [
   "posthog-staging-telemetry-v1",
   "PostHog Staging Telemetrie / Privacy Projection",
   "staging_deployed",
   "",
   "In Staging eine normale Remy-Aktion auslösen und anschließend in PostHog das eingegangene gradecrew.crew.* Event samt erlaubten Properties prüfen. Danach datensparsames Error Tracking V1 umsetzen."
  ],
  [
   "bug-ops-v1",
   "BugOps / Fehler-Inbox und sichere Reparaturautomatik",
   "staging_deployed",
   "",
   "BugOps im Staging als Admin praktisch abnehmen: technischen Testfehler melden bzw. vorhandenen Staging-Incident nutzen und Problem melden → Incident → Administration-Badge → BugOps-Ansicht → Lifecycle prüfen. Danach read-only Investigator und sichere Guardian-Brücke bauen."
  ],
  [
   "classroom-student-management-v1",
   "Schüler:innen-/Klassenverwaltung / Classroom Masterprojekt",
   "branch_only",
   "",
   "Build only a static Firebase-free classroom/student UX mock on the feature branch, then review visually before any backend or staging work."
  ],
  [
   "i18n-content-labels-20261005",
   "GC-I18N-03",
   "staging_deployed",
   "",
   "Verify DE/EN, warm browser cache and resuming pre-rollout attempts; integrate bounded tutorial/security patches serially after exact CI/reviews."
  ],
  [
   "web-staging-closeout-20261006",
   "GC-TUTORIAL-01",
   "staging_deployed",
   "",
   "Physical device acceptance pending; remaining Security C–G and 30-participant incident stay open."
  ],
  [
   "security-web-integration-20261006",
   "GC-SECURITY-02",
   "staging_deployed",
   "",
   "Physical device acceptance pending; remaining Security C–G and 30-participant incident stay open."
  ],
  [
   "hero-web-integration-20261006",
   "GC-DESIGN-05",
   "staging_deployed",
   "",
   "GC-DESIGN-05 author repairs bootstrap/login first, then approved compact layout and original Coco tour; Main resolves canonical staging URL. Browser verification unavailable; no bypass."
  ],
  [
   "hero-acceptance-repair-20261006",
   "GC-DESIGN-05",
   "staging_deployed",
   "",
   "Martin verifies actual sign-in and real test creation on canonical staging; earlier f97841b user failure does not count as acceptance of c6eec209."
  ],
  [
   "hero-guest-tour-20261006",
   "GC-DESIGN-05B",
   "staging_deployed",
   "",
   "Martin tests guest Emmi feedback through Wilma, real sign-in and real test creation on canonical Staging; desktop/phone visuals and EN tour remain open."
  ],
  [
   "web-repair-20261007",
   "Web UI / Remy / gated audio choices",
   "staging_deployed",
   "",
   "Await explicit Production approval for the prepared and independently reviewed e82f8a3 Live package (3 existing functions, 10 Hosting paths); no Live mutation before approval. Historical missing original-source recovery and physical device acceptance remain separate open items."
  ],
  [
   "gc-web-polish-20261007",
   "Startbühne und Lehrer-UI-Polish nach Staging-Screenshots",
   "staging_deployed",
   "",
   "Martin checks actual login, normal test creation/saving, and desktop/mobile visuals."
  ],
  [
   "lerninsel-ego-v1",
   "Ego-Lerninsel / erster Unreal-Spielabschnitt",
   "branch_only",
   "",
   "Before large artproduction, define browser/iPad assetbudget and benchmark one representative polishedfox/courtyard scene; no1000-player/device guarantee yet."
  ],
  [
   "img2threejs-codex-install-20261009",
   "img2threejs: lokales Codex-Werkzeug, Games-Zugriff und Assetqualität",
   "integrated",
   "",
   "Responsible game chat reads main guide and records actual skill access/use or justified alternative; asset visual acceptance remains open"
  ],
  [
   "coco-support-memory-20261009",
   "GC-CREW-AI-01",
   "staging_deployed",
   "",
   "Martin can use Coco on local/Staging; review support behavior. Remaining old images get explicit bounded one-time descriptions when needed. No Production approval."
  ],
  [
   "codex-lifecycle-hooks-20261010",
   "GC-HOOKS-01: Lifecycle-Hook-Entwurf und zentrale Rollenabgrenzung",
   "branch_only",
   "",
   "GC-HOOKS-01 role/adaptive rules already on main; PR184 hook design remains branch_only, no hooks installed. Separate six-skill documentation integrated via PR193; actual runtime enforcement requires its own qualified task."
  ],
  [
   "gc-hooks-skills-setup-20261010",
   "GC-HOOKS-01-SKILLS: gezielte lokale Skills und Fachrollen-Zuordnung",
   "integrated",
   "",
   "Use relevant installed skills within concrete authorized specialist tasks; verify discovery on other hosts separately. Hook design/activation remains independent and uninstalled."
  ],
  [
   "privacy-controls-integration-20261010",
   "GC-LAUNCH-CONTROLS-01-PRIVACY: Integration nach belegten Gates vorbereiten",
   "branch_only",
   "",
   "Authorize and qualify existing candidate through exact CombinedCI/peer/target gates; no workflow, runtime change, merge or deploy started in metadata-preparation task."
  ],
  [
   "model-governor-cli-20261010",
   "GC-MODEL-GOVERNOR-01",
   "integrated",
   "",
   "Independent review of PR 199 and green documentation CI; record runtime model/effort and tokens only from a later ordinary CLI job."
  ],
  [
   "pedagogical-pool-20261011",
   "GC-PEDAGOGY-KB-01: geprüfter Aufgabenpool in Testgenerierung",
   "staging_deployed",
   "",
   "Martin creates matching Mittelschule Bayern6/9 test; inspect generated draft and safe pedagogicalPool metadata for use/quality"
  ],
  [
   "dashboard-ipad-tutorial-20261018",
   "GC-BRAND-HERO-MOTION-20261013: kompaktes Dashboard und Tutorialzugang",
   "staging_deployed",
   "",
   "Track footer version and Emmi summary wording/count as scoped observations; real iPad/iPhone and remaining explicit acceptance boundaries remain open. No new deployment from this smoke request."
  ],
  [
   "domain-gradecrew-de-20261022",
   "GC-DOMAIN-01: neue Liveadresse, alte Konten und Links erhalten",
   "integrated",
   "",
   "Existing Native owner continues release chains Secure39851773269 and Teacher39851773260; collect upload/Apple receipts without duplicate starts, then update only that remaining acceptance scope."
  ],
  [
   "extended-question-types-01",
   "GC-EXTENDED-QUESTION-TYPES-01: interaktive Aufgaben und gemeinsamer Lernfundus",
   "staging_deployed",
   "",
   "Martin uses the online lab and creates tasks in his existing authorized test account; record real content/usability feedback. Normal-test/Production integration remains separately owned."
  ],
  [
   "remy-interactive-authoring-20261026",
   "GC-EXTENDED-QUESTION-TYPES-01: automatische Aufgabenrezepte und geprüfte Remy-Erstellung",
   "staging_deployed",
   "",
   "Specify a bounded general recipe/image-sequence extension: learning-action selection, typed assets, private sheet/server crops, actual-image review and secure ordering assessment. No implementation or new paid pilot in this planning turn; previous repair-cost/teacher/device work remains op"
  ],
  [
   "public-entry-release-20261026",
   "Öffentliche Anmeldung und Schülerzugang live; Stagingintegration separat abgleichen",
   "production",
   "",
   "Release owner separately reconciles PR318 into newer Web staging. No additional live deploy required for this completed public-layout scope."
  ],
  [
   "test-card-unification-20261018",
   "GC-TEST-CARDS-20261018",
   "production",
   "",
   "Real signed-in teacher acceptance on iPhone/iPad; no further web deploy needed."
  ],
  [
   "teacher-auth-restore-20261026",
   "GC-IOS-02",
   "integrated",
   "",
   "Physical iPhone/iPad installation and signed-in login, test list, publication toggle, trash, restart/restore acceptance; no App Store submission."
  ],
  [
   "wilma-live-grading-20261028",
   "GC-PEDAGOGY-KB-01",
   "production",
   "",
   "Await explicit Production approval for the prepared and independently reviewed e82f8a3 Live package (3 existing functions, 10 Hosting paths); no Live mutation before approval. Historical missing original-source recovery and physical device acceptance remain separate open items."
  ],
  [
   "secure-appicon-20261118",
   "GC-IOS-02 / GC-RELEASE-06",
   "integrated",
   "",
   "Follow existing full simulator/AAC/signing/upload run29; then verify processed Secure icon and prepare version/reply. DSA still In Review18Nov; no final AppReview submission authorized."
  ],
  [
   "secure-phone-compact-20261118",
   "GC-IOS-02 / GC-RELEASE-06",
   "integrated",
   "",
   "Martin updates to1321 and checks compact phone header, readable questions and always-visible clock. No further build or Store review submission."
  ],
  [
   "secure-entry-logo-20261118",
   "GC-IOS-02 / GC-RELEASE-06",
   "integrated",
   "",
   "Confirm1332TestFlightavailability and actual same logo above entry. No further build/Store review submission. Original first-attempt renderer failure remains retained."
  ]
 ],
 "prs": [
  [
   469,
   "GC-AI-ROUTING-02 · Fundus, KI-Vergleich und Staging-Übergabe zu #468",
   "2026-12-14T14:29:10Z",
   true
  ],
  [
   468,
   "GC-AI-ROUTING-02 · Remy-Fundus, Modellausfall und unabhängige Zweitprüfung im isolierten Labor",
   "2026-12-14T14:28:06Z",
   true
  ],
  [
   295,
   "Firmenzentrale: belegte Funktionen, Blocker und testbare nächste Schritte",
   "2026-12-14T10:40:28Z",
   true
  ],
  [
   462,
   "Classtime: Hotspot-/Material-Praxistest, Aufsatz-/OCR-Erkenntnisse und Übergabe",
   "2026-12-10T00:14:12Z",
   true
  ],
  [
   467,
   "GC-DESIGN-05:19 Bildungsplattformen und20 Dashboard-Entwürfe",
   "2026-12-09T16:37:08Z",
   true
  ],
  [
   464,
   "GC-PEDAGOGY-KB-01 · Papierproben und Korrektur-PDF lokal erproben",
   "2026-12-09T16:23:59Z",
   true
  ],
  [
   466,
   "GC-PEDAGOGY-KB-01 · OCR-Gedächtnis und Doppel-OCR im Korrekturlabor",
   "2026-12-09T15:30:46Z",
   true
  ],
  [
   465,
   "Document Secure 1332 App Review follow-up",
   "2026-12-09T14:49:45Z",
   true
  ],
  [
   463,
   "GC-PEDAGOGY-KB-01 · Klassensätze handschriftlicher Proben importieren",
   "2026-12-09T13:59:43Z",
   true
  ],
  [
   461,
   "GC-GAMES-01: heutigen mobilen Games-Webscope belegen",
   "2026-12-08T16:40:06Z",
   true
  ],
  [
   459,
   "Didacta: vollständige Bewerbungspräsentation und Demo-Nachweise sichern",
   "2026-12-08T15:03:40Z",
   true
  ],
  [
   438,
   "fix: Wilma proposals for existing task formats with original revision and teacher review",
   "2026-12-03T00:15:23Z",
   false
  ],
  [
   456,
   "Kreativlabor: Prüflauf und Lernverlauf sichtbar machen",
   "2026-12-03T00:06:07Z",
   true
  ],
  [
   454,
   "GC-CREW-AI-01: Coco-Sprachpilot für isoliertes Staging",
   "2026-12-02T21:50:24Z",
   true
  ],
  [
   453,
   "GC-PLUGINS-01: Jarvis-Anschlussfrage und Integrationsvorschlag sichern",
   "2026-12-02T20:38:28Z",
   false
  ],
  [
   418,
   "Dokumentiere Kreativlabor-Baukasten, dauerhaften Lernfundus und echte KI-Prüfungen",
   "2026-11-18T20:10:24Z",
   true
  ],
  [
   419,
   "Kreativlabor: Felder und Pfeile mit unabhängig geprüftem autonomem Codex-Pilot",
   "2026-11-18T20:09:51Z",
   true
  ],
  [
   411,
   "Billing: Stripe-Sandbox und Plan für Konten, Schulen und Abrechnung",
   "2026-11-18T17:39:34Z",
   true
  ],
  [
   435,
   "Schüleransicht: seitliche Aufgabenübersicht und kompaktes Handy-Layout als Vorschau",
   "2026-11-18T16:22:53Z",
   true
  ],
  [
   434,
   "Wilma: Antworten mit Lösungen vergleichen und ursprüngliche Fehler sichtbar lassen",
   "2026-11-18T16:19:23Z",
   true
  ],
  [
   432,
   "Wilma: kompakte Schülerübersicht und Sortierung per Spaltenkopf wiederherstellen",
   "2026-11-18T15:23:43Z",
   false
  ],
  [
   430,
   "Schülerstatus und Wilma-Sortierung für freigegebenen Hostingrelease",
   "2026-11-18T14:25:49Z",
   false
  ],
  [
   427,
   "Schülerfortschritt, Wilma-Übersicht und begrenzte Emmi-Überarbeitung vorbereiten",
   "2026-11-18T13:45:37Z",
   true
  ],
  [
   426,
   "Draft: verifiable class export for school pilot",
   "2026-11-12T15:09:28Z",
   true
  ],
  [
   425,
   "Document the GradeCrew writing assignment plan",
   "2026-11-10T14:05:11Z",
   false
  ],
  [
   421,
   "Open revision and negative feedback in compact question dialogs",
   "2026-11-10T13:24:25Z",
   true
  ],
  [
   416,
   "Stage worker isolation for large Remy tests",
   "2026-11-09T11:51:45Z",
   true
  ],
  [
   415,
   "Prevent background test jobs from sharing worker memory",
   "2026-11-09T11:51:04Z",
   true
  ],
  [
   414,
   "Gemeinsame Qualitätsregeln anwenden und neue Aufgabenmeldungen automatisch einordnen",
   "2026-11-09T00:13:22Z",
   false
  ],
  [
   413,
   "Admin: technische Fehler und Aufgabenfeedback trennen; Einsatzdaten sichtbar machen",
   "2026-11-08T22:48:59Z",
   false
  ],
  [
   318,
   "Unify public homepage, account and student entry frame",
   "2026-11-04T18:00:27Z",
   false
  ],
  [
   408,
   "CI: Native-Testpakete cachen und alle Simulator-/Upload-Gates erhalten",
   "2026-11-04T17:16:46Z",
   true
  ],
  [
   366,
   "docs: GradeCrew Schulbetrieb, Export und KI-Bewertung prüfen",
   "2026-11-04T15:40:39Z",
   true
  ],
  [
   406,
   "Plan: Remy-Material und Lernziele in der Testerstellung erklären",
   "2026-10-29T22:07:43Z",
   true
  ],
  [
   396,
   "Wilma Production: automatische Vorschläge, bestätigter Fundus und 20-Euro-Grenze",
   "2026-10-29T22:07:00Z",
   true
  ],
  [
   399,
   "Plan: Aufgabenqualität aus Smileys, Nacharbeit und Fachprüfung verbessern",
   "2026-10-29T20:39:09Z",
   false
  ],
  [
   378,
   "Feedbackaudit: alle48Meldungen gelesen, Belege und offene Abschlüsse",
   "2026-10-29T20:24:56Z",
   false
  ],
  [
   390,
   "Wilma: Stage EUR20 monthly ceiling and teacher-confirmed answer fundus",
   "2026-10-29T08:25:05Z",
   true
  ],
  [
   387,
   "Staging only: keep free-text submissions pending and open a focused Wilma review",
   "2026-10-28T22:58:48Z",
   true
  ],
  [
   383,
   "Keep unmatched text pending and preview automatic Wilma suggestions",
   "2026-10-28T19:11:56Z",
   false
  ],
  [
   374,
   "Draft: synthetischen Schul-Arbeitsexport lokal prüfbar machen",
   "2026-10-28T18:13:37Z",
   true
  ],
  [
   376,
   "Remy: Auto-Punkte als Standard für neue Tests",
   "2026-10-28T18:03:10Z",
   true
  ],
  [
   377,
   "Live-Release: Remy Auto-Punkte ohne Wilma-Vorabänderungen",
   "2026-10-28T18:03:09Z",
   true
  ],
  [
   372,
   "Remy Auto-Punkte: Plan, Prototyp und Live-Übergabe",
   "2026-10-28T18:03:08Z",
   true
  ],
  [
   371,
   "Keep the teacher question editable beside existing audio",
   "2026-10-28T17:08:33Z",
   false
  ],
  [
   361,
   "Isolierter KI-Bildfolgen-Pilot mit freiem Wunsch und geprüften Karten",
   "2026-10-28T16:12:09Z",
   true
  ],
  [
   262,
   "Lerngehirn: Mathe und Deutsch 5/6 mit persönlichem Teilzielnetz und adaptiver KI",
   "2026-10-28T12:28:13Z",
   true
  ],
  [
   253,
   "Lerngehirn: Didaktik, Hilfeverträge und Testnachweise",
   "2026-10-27T18:02:43Z",
   true
  ],
  [
   327,
   "Wilma Staging 2026: wiederholten Hostingverlust und Assembly-Lücke sichern",
   "2026-10-26T21:22:17Z",
   true
  ],
  [
   323,
   "Fachaufträge nach Chat-Scope und Auslastung verteilen",
   "2026-10-26T20:47:08Z",
   true
  ],
  [
   296,
   "24 visuelle Probetests: Nutzerkorrekturen, direkte Werkzeuge und schnelle Prüfansicht",
   "2026-10-26T19:35:37Z",
   true
  ],
  [
   290,
   "docs: Aufgabenfundus für kurze benotbare digitale Leistungsnachweise",
   "2026-10-25T17:22:18Z",
   true
  ],
  [
   306,
   "Visuelle Kurztests: acht PhET-inspirierte Profile für Remy und Emmi",
   "2026-10-25T17:20:46Z",
   true
  ],
  [
   303,
   "GC-DESIGN-05: Konto erstellen, E-Mail-Code und Tutorial-Einstieg",
   "2026-10-25T12:54:21Z",
   true
  ],
  [
   305,
   "docs(security): preserve scoped key investigation and compatibility gate",
   "2026-10-25T12:50:37Z",
   true
  ],
  [
   304,
   "GC-DESIGN-05: Auth-Onboarding mit CI-Nachweis und Mail-Gate erfassen",
   "2026-10-25T12:20:57Z",
   true
  ],
  [
   300,
   "GC-VISUAL-PROTOTYPE-AI-02: Beschriftungen zentrieren und Zuordnung lösen",
   "2026-10-25T11:14:23Z",
   true
  ],
  [
   294,
   "Keep Test starten reachable with the iPad keyboard open",
   "2026-10-22T21:29:05Z",
   true
  ],
  [
   293,
   "GC-BRAIN-01: Masterplan 1.1 mit Aufgabenqualität und zentralem Eingang",
   "2026-10-22T21:13:07Z",
   true
  ],
  [
   214,
   "GC-PEDAGOGY-KB-01: Medien-Vollanalyse planen und Zwischenstand sichern",
   "2026-10-22T08:37:52Z",
   true
  ],
  [
   269,
   "GC-BRAIN-01: Firmenordnung, visueller Entwurf und verbindliche V1-Verträge",
   "2026-10-21T21:54:02Z",
   true
  ],
  [
   271,
   "fix(visual255): JSON-Editor aus der Aufgabenoberfläche entfernen",
   "2026-10-21T21:36:49Z",
   true
  ],
  [
   263,
   "GC-ANALYTICS-01: datensparsame Lehrkraftmessung und klare Quellen",
   "2026-10-21T16:09:10Z",
   true
  ],
  [
   259,
   "GradeCrew: konkrete Datenschutzlücken für IONOS und OpenAI EU",
   "2026-10-21T15:29:52Z",
   true
  ],
  [
   252,
   "Kapitelgrundstruktur: Konzept und konkreter Plan für die bestehende Testerstellung",
   "2026-10-21T12:22:47Z",
   true
  ],
  [
   254,
   "Optionale Testkapitel mit Remy-Planung, Bereichsauswertung und Antwortvergleich",
   "2026-10-21T12:06:28Z",
   true
  ],
  [
   240,
   "feat(math): quellenbasierte Runden mit fortlaufender Wertung und isoliertem Staging",
   "2026-10-18T20:30:29Z",
   true
  ],
  [
   239,
   "Mathe-Spiel: eigener Test, Remy und Lehrplan als Quelle für fortlaufende Runden",
   "2026-10-18T19:47:10Z",
   true
  ],
  [
   246,
   "Review combined Web fixes for cloze, test cards and teacher feedback",
   "2026-10-18T19:36:42Z",
   true
  ],
  [
   245,
   "Unify teacher test cards and use an icon-only trash action",
   "2026-10-18T19:26:52Z",
   true
  ],
  [
   242,
   "fix: Lückentextfelder auf dem iPad leer und neutral anzeigen",
   "2026-10-18T19:17:26Z",
   true
  ],
  [
   237,
   "Wissensreise: testbasierter Plan, Spieleinstellungen und geprüfte isolierte Vorschau",
   "2026-10-14T16:58:17Z",
   true
  ],
  [
   238,
   "Wissensreise: eigene Tests als Lernspiel mit vertrauten Spieleinstellungen",
   "2026-10-14T16:51:47Z",
   true
  ],
  [
   235,
   "docs: Test-Rallye-Plan und isolierte Staging-Nachweise sichern",
   "2026-10-13T21:46:43Z",
   true
  ],
  [
   236,
   "feat: Test-Rallye mit Originaltests und sicherer Spielwertung auf eigenem Staging",
   "2026-10-13T21:45:52Z",
   true
  ],
  [
   234,
   "Lerninsel: kleiner Browserprototyp mit ausführbaren Lehrkraftfragen",
   "2026-10-13T16:33:05Z",
   true
  ],
  [
   230,
   "Lerninsel: adaptierbare Lehrer-Tests, Web-first-Machbarkeit und Kostenplan",
   "2026-10-13T16:33:01Z",
   true
  ],
  [
   224,
   "Fast Quiz: leichte Binomische Formeln für Klasse 10 im bestehenden Live-Modus",
   "2026-10-12T09:33:15Z",
   true
  ],
  [
   220,
   "Lerninsel Level 1: begehbare Referenz mit Schritt-Auswahl, Menü und eigenen Saves",
   "2026-10-11T19:49:10Z",
   true
  ],
  [
   219,
   "Lerninsel Level 1: ausführlicher Plan, Spielbrief und Abnahmematrix",
   "2026-10-11T12:54:37Z",
   true
  ],
  [
   208,
   "GC-PEDAGOGY-KB-01: Lehrplan-Vollauswertung planen und Arbeitsstand sichern",
   "2026-10-11T01:22:51Z",
   true
  ],
  [
   141,
   "GC-CLASSROOM-01: Identität, Klassen und Lehrer-/Schülernavigation",
   "2026-10-11T00:50:53Z",
   true
  ],
  [
   206,
   "docs(governor): specify local App Server chat client",
   "2026-10-11T00:03:59Z",
   true
  ],
  [
   203,
   "feat(chat): add scoped GradeCrew preflight candidate",
   "2026-10-10T23:55:30Z",
   true
  ],
  [
   204,
   "docs: GC-RESTORE-01 encrypted secrets and isolated recovery evidence",
   "2026-10-10T23:04:04Z",
   true
  ],
  [
   197,
   "GC-POCOCK-IMPLEMENT-01: prüfbare Briefs, Frontier und angewandte Arbeitsabläufe",
   "2026-10-10T22:01:22Z",
   true
  ],
  [
   191,
   "Privacy: account memory controls outside Coco chat and 20-point audit",
   "2026-10-10T15:47:17Z",
   true
  ],
  [
   189,
   "GC-LAUNCH-CONTROLS-01: technical security role and 20 launch checks",
   "2026-10-10T15:14:56Z",
   true
  ],
  [
   188,
   "GradeCrew: privacy, legal and fair UX role with 20 launch controls",
   "2026-10-10T15:14:55Z",
   true
  ],
  [
   175,
   "Lerninsel: Vier-Rätsel-Prototyp, gesicherte Weltvorschau und Integrationsprüfung",
   "2026-10-10T11:15:19Z",
   true
  ],
  [
   187,
   "GC-CREW-AI-01-CHAT-UI: record locally verified Coco correction",
   "2026-10-10T11:05:18Z",
   true
  ],
  [
   186,
   "Coco: remove memory editor from chat, preserve account persistence",
   "2026-10-10T11:04:39Z",
   true
  ],
  [
   185,
   "GC-GAMES-PIPELINE-01: Design-Draft für gemeinsame Games-Grundlage und Entwicklermodus",
   "2026-10-10T11:04:36Z",
   true
  ],
  [
   184,
   "GC-HOOKS-01: coordinator-only rule and scoped lifecycle hook design",
   "2026-10-10T10:59:02Z",
   true
  ],
  [
   171,
   "Expedition: native twelve-station coastal learning game",
   "2026-10-08T09:54:01Z",
   true
  ],
  [
   173,
   "GC-GAMES-ESCAPE-VISUAL-01: Lerninsel mit 21 Layoutmotiven und ausführlichem Spielbuch",
   "2026-10-07T22:04:50Z",
   true
  ],
  [
   160,
   "Bruchpizzeria: echte Teller, Gastübergabe, Abwasch und Müllkosten",
   "2026-10-07T21:51:06Z",
   true
  ],
  [
   158,
   "GC-GAMES-PIZZA-01: Bruchpizzeria Browser-Pilot mit echten Schnitten",
   "2026-10-06T23:19:51Z",
   true
  ],
  [
   153,
   "docs(games): Spielbriefing, Enginewahl und belegte Produktionslektionen",
   "2026-10-06T15:52:00Z",
   false
  ],
  [
   143,
   "GC-DESIGN-05: interaktiver Crew-Startbildschirm mit Wortarten-Beispielen",
   "2026-10-06T12:14:48Z",
   true
  ],
  [
   11,
   "Freitext-Prüfhilfe mit Ampelpriorisierung",
   "2026-10-01T21:12:17Z",
   true
  ],
  [
   14,
   "Add GradeCrew branch governance and reusable Firebase emulator gates",
   "2026-10-01T22:28:57Z",
   true
  ],
  [
   15,
   "Plan GradeCrew internationalization foundation",
   "2026-10-01T22:40:12Z",
   true
  ],
  [
   25,
   "Prepare shared voice, locale and quality admission contracts",
   "2026-10-02T01:02:23Z",
   true
  ],
  [
   27,
   "Fix Escape tutor duplicate calls, stale cache and failure fallback",
   "2026-10-02T06:43:58Z",
   true
  ],
  [
   26,
   "Automatic quality-bound AI routing, budgets and model cost statistics",
   "2026-10-02T06:48:13Z",
   true
  ],
  [
   28,
   "GradeCrew Games Design System foundation",
   "2026-10-02T07:32:59Z",
   true
  ],
  [
   24,
   "GC-AI-GATEWAY-01: Multi-provider AI gateway foundation",
   "2026-10-02T07:54:14Z",
   true
  ],
  [
   2,
   "GradeCrew Games: gemeinsamer Hub und klare Modulstruktur",
   "2026-10-02T10:00:56Z",
   true
  ],
  [
   29,
   "Add OpenAI as second provider behind the GradeCrew AI gateway",
   "2026-10-02T10:11:12Z",
   true
  ],
  [
   37,
   "Automate safe staging deploys for the AI gateway",
   "2026-10-02T10:14:30Z",
   true
  ],
  [
   10,
   "Escape Room MVP: lernwirksame Referenzwelt „Die verriegelte Schule“",
   "2026-10-02T14:41:32Z",
   true
  ],
  [
   51,
   "Run Combined CI on Web pull-request merge results",
   "2026-10-02T22:57:27Z",
   false
  ],
  [
   53,
   "Prototype: steuerbarer Escape-Adventure-Raum 1",
   "2026-10-02T23:37:37Z",
   true
  ],
  [
   56,
   "Prototype: Expedition Amazonas multi-level Escape",
   "2026-10-03T07:17:45Z",
   true
  ],
  [
   65,
   "Plan Guardian support for complex tasks, visual review and whole-code audits",
   "2026-10-04T09:54:17Z",
   true
  ],
  [
   78,
   "Guardian: pilot-tutorial-later-a11y-20261004",
   "2026-10-04T10:54:13Z",
   true
  ],
  [
   60,
   "Escape Masterpiece: phased Jungle reference-world polish",
   "2026-10-04T11:22:00Z",
   true
  ],
  [
   83,
   "Escape Visual Masterpiece: Amazonas art direction and Camp reference scene",
   "2026-10-04T15:44:57Z",
   true
  ],
  [
   112,
   "Make evidence reviews mandatory for GradeCrew learning decisions",
   "2026-10-04T19:44:27Z",
   true
  ],
  [
   118,
   "Guardian: startscreen-masterpiece-v4-20261004",
   "2026-10-04T19:58:40Z",
   true
  ],
  [
   137,
   "Reconcile bilingual cache bust and semantic header labels",
   "2026-10-05T07:07:58Z",
   true
  ],
  [
   140,
   "GC-I18N-03: record verified CI, task handoff and integration gates",
   "2026-10-06T05:11:38Z",
   false
  ],
  [
   126,
   "GC-AUTOMATION-08: gated task profiles and separate Games chain",
   "2026-10-05T21:16:38Z",
   true
  ],
  [
   142,
   "GC-PLUGINS-01: Video-, Plugin- und Skills-Recherche für GradeCrew",
   "2026-10-05T23:15:19Z",
   false
  ],
  [
   145,
   "GC-IOS-02: reconcile 0.1.8 TestFlight evidence and 0.1.9 Xcode handoff",
   "2026-10-05T23:45:39Z",
   true
  ],
  [
   146,
   "GC-SECURITY-02: guard start reads, preserve retry identity and lock dependencies",
   "2026-10-06T05:20:14Z",
   true
  ]
 ],
 "runs": [
  [
   49309428851,
   "GradeCrew Development Status",
   "docs/gc-ai-routing-02-pruefungen-20261214",
   "success",
   "2026-12-14T14:29:46Z",
   ".github/workflows/development-status.yml",
   "cf2051cc3f771e6416308bf5d82a79c1dee75239"
  ],
  [
   49309428842,
   "Project handoff checks",
   "docs/gc-ai-routing-02-pruefungen-20261214",
   "success",
   "2026-12-14T14:29:27Z",
   ".github/workflows/handoff-check.yml",
   "cf2051cc3f771e6416308bf5d82a79c1dee75239"
  ],
  [
   49306028392,
   "GradeCrew Development Status",
   "main",
   "success",
   "2026-12-14T14:13:09Z",
   ".github/workflows/development-status.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   49267201499,
   "Project handoff checks",
   "feat/gc-brain-clear-navigation-20261022",
   "success",
   "2026-12-14T10:39:28Z",
   ".github/workflows/handoff-check.yml",
   "57786115dbc39fd0422d7a855895580251b631b6"
  ],
  [
   49267201465,
   "GradeCrew Development Status",
   "feat/gc-brain-clear-navigation-20261022",
   "success",
   "2026-12-14T10:39:36Z",
   ".github/workflows/development-status.yml",
   "57786115dbc39fd0422d7a855895580251b631b6"
  ],
  [
   49267201428,
   "Firmenzentrale UI checks",
   "feat/gc-brain-clear-navigation-20261022",
   "cancelled",
   "2026-12-14T10:39:30Z",
   ".github/workflows/firmenzentrale-ui.yml",
   "57786115dbc39fd0422d7a855895580251b631b6"
  ],
  [
   49238196880,
   "Admit unchanged homepage after verified pilot",
   "main",
   "failure",
   "2026-12-14T07:47:23Z",
   ".github/workflows/guardian-admit-after-pilot.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   49238101317,
   "GradeCrew Stage Guardian",
   "main",
   "success",
   "2026-12-14T07:47:12Z",
   ".github/workflows/stage-guardian.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   49169782433,
   "GradeCrew Release Control",
   "main",
   "success",
   "2026-12-13T22:02:40Z",
   ".github/workflows/release-control.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   49167794422,
   "GradeCrew Development Status",
   "main",
   "success",
   "2026-12-13T21:43:24Z",
   ".github/workflows/development-status.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   49114455472,
   "Admit unchanged homepage after verified pilot",
   "main",
   "failure",
   "2026-12-13T13:18:26Z",
   ".github/workflows/guardian-admit-after-pilot.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   49114408637,
   "GradeCrew Stage Guardian",
   "main",
   "success",
   "2026-12-13T13:18:17Z",
   ".github/workflows/stage-guardian.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   49068287360,
   "GradeCrew Release Control",
   "main",
   "success",
   "2026-12-13T04:47:14Z",
   ".github/workflows/release-control.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   49066945928,
   "GradeCrew Development Status",
   "main",
   "success",
   "2026-12-13T04:30:57Z",
   ".github/workflows/development-status.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   49031646044,
   "Admit unchanged homepage after verified pilot",
   "main",
   "failure",
   "2026-12-12T22:00:20Z",
   ".github/workflows/guardian-admit-after-pilot.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   49031594339,
   "GradeCrew Stage Guardian",
   "main",
   "success",
   "2026-12-12T22:00:09Z",
   ".github/workflows/stage-guardian.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   48959805147,
   "GradeCrew Release Control",
   "main",
   "success",
   "2026-12-12T09:50:23Z",
   ".github/workflows/release-control.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   48958779540,
   "GradeCrew Development Status",
   "main",
   "success",
   "2026-12-12T09:38:47Z",
   ".github/workflows/development-status.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   48938185020,
   "Admit unchanged homepage after verified pilot",
   "main",
   "failure",
   "2026-12-12T05:48:39Z",
   ".github/workflows/guardian-admit-after-pilot.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   48938137322,
   "GradeCrew Stage Guardian",
   "main",
   "success",
   "2026-12-12T05:48:30Z",
   ".github/workflows/stage-guardian.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   48814603909,
   "GradeCrew Release Control",
   "main",
   "success",
   "2026-12-11T15:32:37Z",
   ".github/workflows/release-control.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   48810771185,
   "GradeCrew Development Status",
   "main",
   "success",
   "2026-12-11T15:12:19Z",
   ".github/workflows/development-status.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   48751627332,
   "Admit unchanged homepage after verified pilot",
   "main",
   "failure",
   "2026-12-11T09:10:58Z",
   ".github/workflows/guardian-admit-after-pilot.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   48751540867,
   "GradeCrew Stage Guardian",
   "main",
   "success",
   "2026-12-11T09:10:45Z",
   ".github/workflows/stage-guardian.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   48670902586,
   "GradeCrew Release Control",
   "main",
   "success",
   "2026-12-10T23:17:56Z",
   ".github/workflows/release-control.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   48666586071,
   "GradeCrew Development Status",
   "main",
   "success",
   "2026-12-10T22:51:34Z",
   ".github/workflows/development-status.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   48566873506,
   "Admit unchanged homepage after verified pilot",
   "main",
   "failure",
   "2026-12-10T14:22:04Z",
   ".github/workflows/guardian-admit-after-pilot.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   48566764140,
   "GradeCrew Stage Guardian",
   "main",
   "success",
   "2026-12-10T14:21:51Z",
   ".github/workflows/stage-guardian.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   48464427671,
   "GradeCrew Release Control",
   "main",
   "success",
   "2026-12-10T03:27:27Z",
   ".github/workflows/release-control.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ],
  [
   48462037687,
   "GradeCrew Development Status",
   "main",
   "success",
   "2026-12-10T03:09:37Z",
   ".github/workflows/development-status.yml",
   "4e09043cecda5003986c6db71d16b0b2f3447b30"
  ]
 ]
};
