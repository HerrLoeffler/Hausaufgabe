"use strict";

const { core, signalSolution, parseVisualTask } = require("./visual-task");
const { extractContentLocale } = require("./content-locale");

const ID = "nt-signal";
const circuits = ["parallel", "series"];
const prompt = "Ein geschlossener Schalter verbindet seine Kontakte. Wann leuchtet die Lampe?";

function signalQuestion(circuit, { index = 0, grade = "6", subject = "Natur und Technik", previous } = {}) {
  const prior = previous ? parseVisualTask(previous.visualTask, {points: previous.points}) : null;
  if (prior && prior.spec.layout !== "signal") throw Error("Keine Signalaufgabe.");
  const task = {
    schemaVersion: 2, id: prior?.id || "nt-signal-" + index, revision: prior ? prior.revision + 1 : 0,
    title: "Das gemeinsame Signal", format: "table", subject: prior?.subject || subject,
    grade: prior?.grade || String(grade), prompt: prior ? previous.text : prompt, maxPoints: 1,
    hint: "Wähle für jede Zeile an oder aus. Alle vier Zeilen zusammen zählen einen Punkt.",
    objective: "Für jede Schalterstellung den Stromweg prüfen.",
    rationale: circuit === "parallel" ? "Ein geschlossener Weg genügt." : "Der einzige Stromweg muss durch beide Schalter führen.",
    spec: core.signalSpec(circuit), solution: signalSolution(circuit),
  };
  const visualTask = JSON.stringify(task);
  parseVisualTask(visualTask, { points: 1 });
  return { type: "visual", text: task.prompt, points: 1, visualTask };
}

// Plan a single native slot for an explicit subject request. Never silently
// use the one-point task to replace arbitrary science, media or variant work.
function prepareSignal(input, plan, version) {
  if (!input.allowedTypes?.includes("visual") || !(input.allowedVisualFormats || ["table"]).includes("table") ||
      input.materials?.length || input.materialIds?.length || input.solutionAudioQuestionCount || input.generationMode === "variant" ||
      extractContentLocale(input.notes, input.contentLocale) !== "de-DE" ||
      !/^(?:nt|natur (?:und|&) technik|physik|hsu|sachunterricht)$/iu.test(String(input.subject || "").trim())) return plan;
  const goal = [input.topic, ...(input.learningGoals || [])].join(" ");
  const parallel = /parallelschaltung|parallele[nr]? schalter/iu.test(goal);
  const series = /reihenschaltung|serienschaltung|schalter in reihe/iu.test(goal);
  if (parallel && series || !parallel && !series && !/das gemeinsame signal/iu.test(goal)) return plan;
  if (!/das gemeinsame signal|schalter|schaltzust[äa]nd/iu.test(goal) || /kein[e]? |nicht |ohne |widerst[äa]nd|spannung|stromst[äa]rke/iu.test(goal)) return plan;
  const slot = plan.slots.find(s => !s.recipeId && s.points === 1);
  if (!slot) return plan;
  const profile = { id: ID, format: "table", version, goal: "Schalterstellungen und Lampenzustand verknüpfen.",
    required: ["Zwei Schalter, eine Lampe, vier Fälle, ein gemeinsamer Punkt."],
    whenNotToUse: ["Messwerte oder offene Erklärungen"] };
  const circuit = series ? "series" : "parallel";
  return { ...plan, profiles: [...plan.profiles, profile],
    slots: plan.slots.map(s => s !== slot ? s : { ...s, recipeId: ID, recipeVersion: version,
      format: "table", goal: profile.goal, circuit }) };
}
function signalSlotError(q, slot) {
  try {
    const t = parseVisualTask(q.visualTask, {points:q.points});
    if (q.type === "visual" && q.points === 1 && q.text === t.prompt &&
        t.spec.layout === "signal" && t.spec.circuit === slot.circuit && q.authoringRecipe?.id === ID &&
        q.authoringRecipe.version === slot.recipeVersion) return [];
  } catch { /* Treat malformed data like a missing native slot. */ }
  return ["Geplante Schaltung mit vier Zuständen und einem gemeinsamen Punkt fehlt."];
}

// Keep model-based review and all admission checks. Only the exact structural
// edit is compiled locally; the caller must never downgrade a signal to prose.
function revisionPlan(data, allowedTypes, formats) {
  const q = data.question;
  if (q?.type !== "visual" || data.targetType && data.targetType !== "visual" ||
      !allowedTypes.includes("visual") || !formats.includes("table")) return null;
  const t = parseVisualTask(q.visualTask, { points: q.points });
  if (t.spec.layout !== "signal") return null;
  const instruction = String(data.instruction || "").trim();
  const match = /^(?:(?:bitte )?(?:ändere|wandle|mach[e]?|stelle|wechsle)\s+(?:(?:die schaltung|sie|das|es)\s+)?(?:auf |in |zu )?(?:eine[r]? )?)?(parallel(?:schaltung)?|reihen?schaltung|in reihe|serienschaltung)(?: um)?[.!]?$/iu.exec(instruction);
  const target = match && !data.variant && !data.requireDifferent && !data.materials?.length &&
    (!data.mediaKind || data.mediaKind === "none") && q.audioIntent?.kind !== "ai_generated" &&
    q.mediaIntent?.kind !== "ai_generated" ? (/^parallel/iu.test(match[1]) ? "parallel" : "series") : null;
  return { task: t, target, question:q };
}
function revisionErrors(plan, q) {
  if (!plan) return [];
  try {
    const t = parseVisualTask(q.visualTask,{points:q.points});
    if (q.type === "visual" && t.spec.layout === "signal" &&
        t.spec.circuit === (plan.target || plan.task.spec.circuit)) return [];
  } catch { /* Existing repair path. */ }
  return ["Die interaktive Signaltabelle muss mit vier Fällen und einem Punkt erhalten bleiben."];
}
module.exports = { ID, signalQuestion, prepareSignal, signalSlotError, revisionPlan, revisionErrors };
