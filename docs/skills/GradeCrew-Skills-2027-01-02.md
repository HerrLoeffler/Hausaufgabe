# GradeCrew · Welche Hilfe soll bei einer kurzen Frage mitdenken?

Recherche unter GC-PLUGINS-01 · Zwischenstand am 2. Januar 2027 · [Projektbasis](https://github.com/HerrLoeffler/Hausaufgabe/blob/4e09043cecda5003986c6db71d16b0b2f3447b30/START_HERE.md)

**Erste Empfehlung mit 9/10:** Die bestehende [Skill-Zuordnung](https://github.com/HerrLoeffler/Hausaufgabe/blob/4e09043cecda5003986c6db71d16b0b2f3447b30/docs/skills/GRADECREW_EXECUTION_SKILLS.md) um wenige Sätze aus dem Schul- und Spielalltag ergänzen und mit Gegenbeispielen prüfen. Entscheidend sind weniger Rückfragen, Fehlervermeidung und geringer Pflegeaufwand. Die Bewertungen sind fachliche Einschätzungen. Es gibt bisher keine gemessene Trefferquote für alle Chats.

## So kurz darf die Frage sein

| Martins Satz | Was der zuständige Fachchat daraus ableiten sollte | Wo der Ablauf endet |
|---|---|---|
| „Bei Antwort drei kommt nichts.“ | Audiomodus und betroffene Spur bestimmen. Fehlende Datei, Laden, Dekodieren und abgelehntes Abspielen auseinanderhalten. | Eine zu schnelle Stimme ist Qualitätsfeedback. Kein automatischer Auftrag, sämtliche Spuren neu zu erzeugen. |
| „Mach die Prozentaufgabe anschaulich.“ | Beim Markieren von 25 % einer Fläche mit 28 gleich großen Feldern sind sieben beliebige Felder richtig. Zwei verschiedene korrekte Muster und sechs bzw. acht Felder gegenprüfen. | Eine Begründung zu Wahlanteilen kann eine andere Aufgabenform verlangen. |
| „Auf dem iPad flutscht mir die Zutat weg.“ | Eingabe und Spielregel trennen. Finger außerhalb lösen, zweiten Finger auflegen, Abbruch und Rückkehr prüfen. Antippen von Zutat und Ziel als Alternative erwägen. | Browser, Unreal-Editor und echtes Gerät ergeben verschiedene Belege. Erst die konkrete Spielfassung feststellen. |
| „Nach der Pause zählt es zweimal.“ | Eine Gutschrift, denselben Vorgang erneut auslösen, laden, anschließend einen neuen Vorgang auslösen. Erwartung bei je einem Punkt ist 1 → 1 → 1 → 2. | Eine lokale Sperre allein belegt keine korrekte Konto- oder Serverbuchung. |
| „Kann ich die Lerninsel morgen einsetzen?“ | Letzten nachgewiesenen Build, normalen Einstieg, Aufgabe, Hilfe und Rückkehr auf dem Zielgerät prüfen. Offene Schritte benennen. | Eine bloße Standfrage startet keinen Build und keine Veröffentlichung. |

Die Beispiele sind Prüfvorschläge. Im [GradeCrew-Audiobeispiel](https://github.com/HerrLoeffler/Hausaufgabe/blob/4e09043cecda5003986c6db71d16b0b2f3447b30/workstreams/two-audio-modes-20261028.md#trackcost-meaning) erforderten fünf Aufgaben mit jeweils vier gesprochenen Antworten im simulierten Test 20 Einzelspuren. Das macht eine gezielte Diagnose wertvoll. [Wiedergabefehler im Browser](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/play), [bestehender Aufgabenkatalog](https://github.com/HerrLoeffler/Hausaufgabe/blob/4e09043cecda5003986c6db71d16b0b2f3447b30/docs/learning/INTERACTIVE_TASK_CATALOG.md), [Auswahl nach Lernziel](https://github.com/HerrLoeffler/Hausaufgabe/blob/4e09043cecda5003986c6db71d16b0b2f3447b30/docs/learning/AUTOMATIC_TASK_SELECTION.md), [W3C zur Alternative zum Ziehen](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) und [Apple zur Prüfung von Bedienungshilfen](https://developer.apple.com/videos/play/wwdc2023/10035/) liefern dafür konkrete Anhaltspunkte.

### Was bei einer kurzen Frage schon funktioniert hat

Eine separate KI-Instanz bekam die erfundene Frage nach einer wegrutschenden, doppelt gezählten Pizzazutat, die Pflicht zum Projektabgleich und die Bitte um benutzte Quellen. Sie bekam weder einen Skillnamen noch eine Lösung vorgegeben. Sie nannte von sich aus `game-feel`, K17 und W03 und unterschied [Unreal-Eingaben](https://github.com/HerrLoeffler/Hausaufgabe/blob/c7d05339f48614c6cbe1f0f0a35801143b9f8d13/games/bruchpizzeria-unreal/Source/Bruchpizzeria/PizzaKitchen.cpp#L140-L145) vom [Webpilot](https://github.com/HerrLoeffler/Hausaufgabe/blob/bc92c38bfa35b7f5803fa0105bd98f13ca7fda62/games/bruchpizzeria/src/main.mjs#L75-L85). Der Webcode beschreibt dort das Schneiden, kein bestätigtes Verschieben von Zutaten. Das zeigt, warum der Fachchat zuerst die Spielfassung prüfen sollte.

Das ist ein einzelner erfolgreicher Quellenbericht der ausführenden Instanz. Er ist weder ein automatisches Protokoll des Skill-Auswahlmechanismus noch ein Gerätebeweis oder ein gemeldeter Produktfehler.

## Was bereits vorhanden ist

- **Zehn zuvor eingerichtete Skills.** Die 28 Dateien aus dem [ersten Manifest](https://github.com/HerrLoeffler/Hausaufgabe/blob/4e09043cecda5003986c6db71d16b0b2f3447b30/docs/skills/installation-20261010.json) und 17 Dateien aus [PR198](https://github.com/HerrLoeffler/Hausaufgabe/blob/4e09043cecda5003986c6db71d16b0b2f3447b30/docs/skills/pocock-implementation-20261010/checkpoint.json) stimmen lokal in allen 45 SHA-256-Prüfsummen überein. Es sind fünf Firebase-Skills, frontend-design und vier GradeCrew-Skills für offene Entscheidungen, Prototypen, Reviews und kleine Lerneinheiten. Bei allen vier erlaubt die lokale Konfiguration die selbstständige Auswahl. Die [damalige Probe](https://github.com/HerrLoeffler/Hausaufgabe/blob/4e09043cecda5003986c6db71d16b0b2f3447b30/workstreams/pocock-skills-implementation-20261010.md) wies keine konkrete automatische Dateiauswahl nach.
- **Game Feel und img2threejs** ergänzen die zehn. Für eine verzögerte Eingabe ist die erste Hilfe passend. Eine Figur nach einer Bildvorlage ist ein möglicher Anlass für die zweite. Für eine reine Punktefrage reicht der Spielvertrag.
- **GitHub und GradeCrew Central** liefern Projektbelege. Der direkte GitHub-Zugriff funktionierte in dieser Recherche. Werkzeuge für Blender, Figma, Context7, Video und Audio sind in der Sitzung sichtbar. Ihre Sichtbarkeit allein sagt nichts über Konten, eine laufende Editorverbindung oder kostenpflichtige Aufrufe.
- **27 Suchanfragen im [Pluginverzeichnis](https://chatgpt.com/plugins)** lieferten bei maximal zehn Ergebnissen je Anfrage 92 unterschiedliche Anzeigenamen einschließlich fachfremder Treffer. „Blender“ lieferte keinen Treffer, obwohl lokale Blender-Werkzeuge sichtbar sind. Das Verzeichnis und die tatsächlich bereitgestellten Werkzeuge ergänzen sich. Für Firebase ist das komplette Plugin im Suchergebnis als nicht installiert markiert, die fünf gezielten Skills sind vorhanden. [Firebase unterscheidet Skills und den Serverzugriff](https://firebase.google.com/docs/ai-assistance/agent-skills).

## Ein eigener Versuch mit der Spielbibliothek

Die lokale Sammlung vom 29.12.2026 enthält **35 Themen und 89 Beispiele** für Web/JS, Godot, Three.js, Unreal und Unity. Zehn Suchläufe wurden nur lesend ausgeführt. „Zutat“ und „Im Pizzaspiel reagiert der Teig zu spät“ ergaben keinen Treffer. „Ablegen“ lieferte K17 für sicheres Greifen und Ablegen. „Ziehen“ fand zuerst das Anziehen von Sammelobjekten. Mit dem Beispiel-Filter Web/JS und 2D stand W03 für Finger- oder Maussteuerung vorn. „Belohnung“ führte zu J03 für eine einmalige lokale Gutschrift.

**Konsequenz für den Fachchat.** Den kurzen Satz zuerst auf die Mechanik und die tatsächlich verwendete Technik beziehen. Das Webbeispiel [Pointer Capture](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture) gilt für eine Webfassung. Beim nativen Projekt sind die Eingaben der jeweiligen Engine maßgeblich. Eine Suche im Wissensbestand ist noch kein Test am Spiel.

Für [Bruchpizzeria](https://github.com/HerrLoeffler/Hausaufgabe/blob/c7d05339f48614c6cbe1f0f0a35801143b9f8d13/games/bruchpizzeria-unreal/Source/Bruchpizzeria/PizzaMouseAutomation.cpp), [Lerninsel](https://github.com/HerrLoeffler/Hausaufgabe/blob/ee994cbc8e61134d3daa72dd46f1a589205ec6a5/games/lerninsel-unreal/Source/Lerninsel/IslandLevelOneAutomation.cpp) und [Expedition](https://github.com/HerrLoeffler/Hausaufgabe/blob/a56b2a6bca8fab0a708dcb3d4e64a6a1d486949b/games/escape-expedition-unreal/Source/Expedition/ExpeditionAutomation.cpp) liegen an den verlinkten Ständen konkrete Unreal-Editortests vor. Die [Wissensreise](https://github.com/HerrLoeffler/Hausaufgabe/blob/ec7512600bf6d48541cb304d746dca96b78358b5/tools/ui/wissensreise.test.cjs) hat eigene Webtests. Aus der [Lerninsel-Übergabe](https://github.com/HerrLoeffler/Hausaufgabe/blob/ee994cbc8e61134d3daa72dd46f1a589205ec6a5/games/lerninsel-unreal/Production/Level1Reference/HANDOFF.md) lernt man, warum die Unterscheidung wichtig ist. Sechs native Tests waren erfolgreich, die vollständige Route per Maus und Tastatur blieb offen.

**Option für später.** In der hier gefundenen Unreal Engine 5.8.3 sind Unreal MCP und AutomationTestToolset enthalten. Beide Pluginbeschreibungen weisen sie als experimentell und standardmäßig ausgeschaltet aus. Der Zustand eines konkreten laufenden Editors wurde nicht geprüft. [Epic beschreibt](https://dev.epicgames.com/documentation/unreal-engine/unreal-mcp-in-unreal-editor?application_version=5.8) eine lokale Schnittstelle ohne eigene Authentifizierung, die auch Änderungen und Teststarts zulässt. Für eine Quellenauskunft genügt GitHub. Kein Start und keine zusätzliche Installation in dieser Recherche.

## Wo das Wissen hingehört

| Ansatz | Eignung | Abwägung nach Fehlervermeidung, Wiederverwendung und Pflege |
|---|---|---|
| Kurze Projektregel mit Verweis auf die vorhandene Zuordnung | 9/10 | Deckt wiederkehrende Entscheidungen ab und bleibt gemeinsam prüfbar. Der betreffende Chat muss die Projektregeln erhalten. |
| Eng benannter Skill pro wiederkehrendem Fachablauf | 9/10 | Liefert Gegenproben und Beispiele bei Bedarf. Der Name muss die Tätigkeit erkennen lassen und an realistischen Sätzen geprüft werden. |
| Plugin mit zusätzlichem Systemzugriff | 6/10 | Wertvoll, sobald ein benötigter Beleg wirklich fehlt. Zusätzliche Berechtigungen und Pflege lohnen sich bei reinen Wissensfragen selten. |
| Alle Hilfen dauerhaft in jeden Prompt | 3/10 | Funktioniert als Einzelanweisung, erzeugt Wiederholung und lässt konkurrierende Anweisungen leichter entstehen. |

[OpenAI zu Projektregeln](https://learn.chatgpt.com/docs/agent-configuration/agents-md) und [OpenAI zu Skills](https://learn.chatgpt.com/docs/build-skills) erklären die Trennung. Codex kann einen Skill von sich aus auswählen. In der CLI ab 0.176.0 erscheinen zunächst standardmäßig Name und Pfad. Ein aussagekräftiger Name ist daher besonders wichtig. Für gemeinsame Skills unterstützt Codex im ausgecheckten Projekt `.agents/skills`. Die vorhandenen Quellen im GitHub-Ordner `docs/skills` werden dadurch nicht automatisch zu aktiven Skills im lokalen ChatGPT-Projektspiegel. Von den hier sichtbaren persönlichen Skills ist keine zweite Kopie nötig.

**Entwurf für den vorhandenen Projektleitfaden, noch nicht aktiviert**

> Leite aus Martins Worten die sachliche Aufgabe ab. Bei Hörproblemen zuerst die konkrete Spur, bei Lernaufgaben das Lernziel und die zulässigen Lösungen, bei Spielproblemen die Spielfassung und Kernhandlung bestimmen. Verwende die passende vorhandene Hilfe, wenn sie den nächsten Schritt verbessert. Berichte den entscheidenden Beleg und was offen ist. Eine Frage nach dem Stand allein löst keine Änderung aus.

Für die weitere Prüfung trennen wir die passende Entscheidung, das tatsächliche Lesen der Skilldatei und das beobachtete Ergebnis. Ein treffender Antworttext allein belegt nur die Entscheidung. Als methodische Grundlage dienen die [Hinweise zu realistischen Vergleichsaufgaben](https://agentskills.io/skill-creation/evaluating-skills).

*Die Recherche verändert keine App, Rollen, aktiven Skills, Geräte- oder Servereinstellungen. Die dokumentierten Beispiele wurden nicht als App- oder Gerätetests ausgeführt.*
