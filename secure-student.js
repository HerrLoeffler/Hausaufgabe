import { requestStudentSubmitConfirmation } from "./student-submit-confirm.mjs";
import { answerIsComplete } from "./shared/answer-completion.mjs";
import {mountPublicEntryShell,setPublicEntryShellVisible} from "./shared/public-entry-shell.mjs";
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { firebaseConfig } from "./firebase-config.js";
import { createSecureAssessmentClient } from "./secure-assessment-client.js";
import { assessmentContentLabels } from "./shared/i18n/assessment-locale.mjs?v=3";
import { formatMathText } from "./shared/math-display.mjs?v=1";

const app = initializeApp(firebaseConfig, "gradecrew-secure-student");
const api = createSecureAssessmentClient(app);
const params = new URLSearchParams(location.search);
const quizId = String(params.get("test") || "").trim();
const $ = id => document.getElementById(id);

function syncStudentHomeLinks() {
  const home = new URL("./", location.href);
  if (/^en(?:-|$)/i.test(document.documentElement.lang)) home.searchParams.set("lang", "en");
  document.querySelectorAll(".secureBrand,.secureEntryBack").forEach(link => { link.href = home.href; });
  const entry = new URL("./secure-student.html", location.href);
  entry.searchParams.set("lang", /^en(?:-|$)/i.test(document.documentElement.lang) ? "en" : "de");
  document.querySelectorAll("[data-secure-new-test]").forEach(link => { link.href = entry.href; });
}
syncStudentHomeLinks();
addEventListener("gradecrew:ui-locale-changed", syncStudentHomeLinks);


let currentQuiz = null;
let currentAttempt = null;
let currentPaper = [];
let waitingPoll = null;
let timerInterval = null;
let submitting = false;
let confirmationPending = null;
let runningPoll = null;
let frozenAnswers = null;

function setConnection(online, text) {
  const node = $("secureConnection");
  node.textContent = text || (online ? "Verbunden" : "Offline");
  node.classList.toggle("online", Boolean(online));
  node.classList.toggle("offline", !online);
}

function showOnly(id) {
  document.body.classList.toggle("secureEntryMode", id === "secureJoin");
  if(id === "secureJoin") mountPublicEntryShell(document,document.body,[$("secureJoin")]);
  setPublicEntryShellVisible(document,id === "secureJoin");
  ["secureJoin", "secureLoading", "secureIntro", "secureWaiting", "secureAssessment", "secureResult", "secureError"]
    .forEach(name => $(name)?.classList.toggle("hidden", name !== id));
}

function clearTimers() {
  if (waitingPoll) clearInterval(waitingPoll);
  if (timerInterval) clearInterval(timerInterval);
  if (runningPoll) clearInterval(runningPoll);
  waitingPoll = null;
  timerInterval = null;
  runningPoll = null;
}

function freezeAnswers() {
  confirmationPending?.abort();
  if (!frozenAnswers) frozenAnswers = JSON.parse(JSON.stringify(collectAnswers()));
  const form = $("secureAssessmentForm");
  if (form) {
    form.inert = true;
    form.querySelectorAll("input, textarea, select, button").forEach(control => { control.disabled = true; });
  }
  return frozenAnswers;
}

function watchRunningAssessment() {
  let busy = false;
  runningPoll = setInterval(async () => {
    if (busy || submitting) return;
    busy = true;
    try {
      // Lightweight authenticated status read: no questions/paper are loaded.
      const response = await api.resume(quizId, { stateOnly: true });
      if (response?.status === "submitted" && response.receipt) {
        showReceipt(response.receipt);
      } else if (response?.quiz?.ended || frozenAnswers) {
        freezeAnswers();
        await submitAssessment(true);
      }
    } catch (error) {
      if (error.code === "unavailable") setConnection(false, "Verbindung unterbrochen");
      else { saveDraft(); clearTimers(); showError(error); }
    } finally { busy = false; }
  }, 5000);
}

function draftKey() {
  return `gradecrew_secure_answers:v1:${quizId}:${currentAttempt?.attemptId || "pending"}`;
}

function readDraft() {
  try { return JSON.parse(sessionStorage.getItem(draftKey()) || "null") || {}; }
  catch { return {}; }
}

function saveDraft() {
  if (!currentAttempt?.attemptId || !currentPaper.length) return;
  try {
    sessionStorage.setItem(draftKey(), JSON.stringify(collectAnswers()));
    const confirmedOrders = currentPaper.filter(question => question.type === "ordering"
      && document.querySelector(`.secureQuestion[data-qid="${CSS.escape(question.id)}"]`)?.dataset.orderingTouched === "1");
    sessionStorage.setItem(draftKey() + ":ordering", JSON.stringify(confirmedOrders.map(question => question.id)));
  } catch {}
}

function clearDraft() {
  try {
    sessionStorage.removeItem(draftKey());
    sessionStorage.removeItem(draftKey() + ":ordering");
  } catch {}
}

function formatMinutes(minutes) {
  const value = Number(minutes);
  if (!value) return "Ohne Zeitlimit";
  return `${value} ${value === 1 ? "Minute" : "Minuten"}`;
}

function formatClock(milliseconds) {
  const total = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function fillIntro(quiz) {
  currentQuiz = quiz;
  $("secureMeta").textContent = [quiz.subject, quiz.grade ? `Klasse ${quiz.grade}` : ""].filter(Boolean).join(" · ");
  $("secureTitle").textContent = quiz.title || "Test";
  $("secureDescription").textContent = quiz.description || "";
  $("secureFacts").replaceChildren();
  [
    `${Number(quiz.questionCount) || 0} Aufgaben`,
    `${Number(quiz.totalPoints) || 0} Punkte`,
    formatMinutes(quiz.timeLimitMinutes),
    quiz.startMode === "teacher" ? "Gemeinsamer Start" : "Eigener Start"
  ].forEach(text => {
    const span = document.createElement("span");
    span.textContent = text;
    $("secureFacts").appendChild(span);
  });
  $("secureStartBtn").textContent = quiz.startMode === "teacher" ? "Ich bin bereit" : "Test starten";
}

function showError(error, { retry = true, returnToIntro = false } = {}) {
  clearTimers();
  const host = $("secureError");
  host.replaceChildren();
  const icon = document.createElement("div");
  icon.className = "secureResultIcon";
  icon.textContent = "!";
  const title = document.createElement("h1");
  title.textContent = "Test kann gerade nicht fortgesetzt werden";
  const copy = document.createElement("p");
  copy.textContent = (error?.message || "Unbekannter Fehler.") + (error?.reference ? ` · Fehlerkennung: ${error.reference}` : "");
  host.append(icon, title, copy);
  if (retry) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button primary";
    button.textContent = returnToIntro ? "Zurück zur Eingabe" : "Erneut versuchen";
    button.addEventListener("click", () => returnToIntro ? showOnly("secureIntro") : location.reload());
    host.appendChild(button);
  }
  if (!currentAttempt) {
    const link = document.createElement("a");
    link.href = "./secure-student.html";
    link.className = "button secondary";
    link.textContent = "Anderen Testcode eingeben";
    host.appendChild(link);
  }
  showOnly("secureError");
}

function showWaiting(attempt) {
  currentAttempt = attempt;
  showOnly("secureWaiting");
  $("secureWaitingName").textContent = attempt.studentName || "";
  if (waitingPoll) clearInterval(waitingPoll);
  let busy = false;
  waitingPoll = setInterval(async () => {
    if (busy) return;
    busy = true;
    try {
      const response = await api.resume(quizId);
      setConnection(true, "Verbunden");
      if (!response) return;
      if (response.status === "running" && Array.isArray(response.paper)) {
        clearInterval(waitingPoll);
        waitingPoll = null;
        enterAssessment(response);
      } else if (response.status === "submitted" && response.receipt) {
        clearInterval(waitingPoll);
        waitingPoll = null;
        showReceipt(response.receipt);
      }
    } catch (error) {
      if (error.code === "unavailable") setConnection(false, "Verbindung unterbrochen");
      else showError(error);
    } finally {
      busy = false;
    }
  }, 1800);
}

function questionShell(question, index) {
  const section = document.createElement("section");
  section.className = "secureQuestion";
  section.dataset.qid = question.id;
  section.dataset.type = question.type;

  const head = document.createElement("div");
  head.className = "secureQuestionHead";
  const no = document.createElement("span");
  no.className = "secureQuestionNo";
  no.textContent = `Aufgabe ${index + 1}`;
  const points = document.createElement("span");
  points.className = "securePoints";
  points.textContent = `${Number(question.points) || 0} P.`;
  head.append(no, points);
  section.appendChild(head);

  const title = document.createElement("h2");
  if (question.type === "gapfill") title.textContent = "Lückentext";
  else if (question.audioPresentation === "listening-only") title.textContent = String(question.audioInstruction || "").trim() || (question.type === "truefalse" ? assessmentContentLabels(currentQuiz?.contentLocale).listeningTrueFalseInstruction : assessmentContentLabels(currentQuiz?.contentLocale).missingListeningInstruction);
  else title.innerHTML = formatMathText(question.text || "Aufgabe");
  section.appendChild(title);

  if (question.image?.src) {
    const figure = document.createElement("figure");
    const image = document.createElement("img");
    image.className = "secureQuestionImage";
    image.src = question.image.src;
    image.alt = question.image.alt || assessmentContentLabels(currentQuiz?.contentLocale).questionImage;
    figure.appendChild(image);
    section.appendChild(figure);
  }
  if (question.audio?.src) {
    const audioBox = document.createElement("div");
    audioBox.className = "secureQuestionAudio";
    const label = document.createElement("strong");
    label.textContent = "🔊 Höraufgabe";
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.setAttribute("controlslist", "nodownload noplaybackrate");
    audio.preload = "metadata";
    audio.src = question.audio.src;
    audio.setAttribute("aria-label", `Audio zu Aufgabe ${index + 1} anhören`);
    audioBox.append(label, audio);
    section.appendChild(audioBox);
  }
  return section;
}

function renderOptions(section, question, multiple = false) {
  const contentLabels = assessmentContentLabels(currentQuiz?.contentLocale);
  const imageOnly = question.imageChoicesOnly === true && question.options?.length >= 2 && question.options.every(option => option.image?.src);
  (question.options || []).forEach((option, shownIndex) => {
    const label = document.createElement("label");
    label.className = "secureChoice";
    const input = document.createElement("input");
    input.type = multiple ? "checkbox" : "radio";
    input.name = `q_${question.id}`;
    input.value = option.id;
    const body = document.createElement("span");
    const text = document.createElement("span");
    text.dataset.i18nContent = "1";
    text.innerHTML = formatMathText(question.audioAnswerMode === "audio-only" ? `${contentLabels.answer} ${shownIndex + 1}` : imageOnly ? contentLabels.imageChoice(shownIndex) : option.text || contentLabels.answer);
    if (question.audioAnswerMode === "audio-only") {
      text.hidden = true;
      input.setAttribute("aria-label", `${contentLabels.answer} ${shownIndex + 1}`);
    }
    body.appendChild(text);
    if (question.audioAnswerMode === "audio-only" && option.audio?.src) {
      const player = document.createElement("audio");
      player.controls = true;
      player.setAttribute("controlslist", "nodownload noplaybackrate");
      player.preload = "metadata";
      player.src = option.audio.src;
      player.setAttribute("aria-label", `${contentLabels.answer} ${shownIndex + 1}`);
      player.addEventListener("click", event => event.stopPropagation());
      body.appendChild(player);
    }
    if (option.image?.src) {
      const image = document.createElement("img");
      image.className = "secureOptionImage";
      image.src = option.image.src;
      image.alt = option.image.alt || (imageOnly ? "" : contentLabels.answerImage);
      body.appendChild(image);
    }
    label.append(input, body);
    section.appendChild(label);
  });
}

function memoLabel(index) {
  return `${assessmentContentLabels(currentQuiz?.contentLocale).answer} ${index + 1}`;
}

function memoContent(item, index) {
  const body = document.createElement("span");
  body.className = "secureAudioMemo";
  body.dataset.i18nContent = "1";
  const label = document.createElement("strong");
  label.textContent = memoLabel(index);
  body.appendChild(label);
  if (item.audio?.src) {
    const player = document.createElement("audio");
    player.controls = true;
    player.setAttribute("controlslist", "nodownload noplaybackrate");
    player.preload = "metadata";
    player.src = item.audio.src;
    player.setAttribute("aria-label", memoLabel(index));
    body.appendChild(player);
  }
  return body;
}

function renderMemoBank(section, question, items) {
  if (question.audioAnswerMode !== "audio-only") return;
  const bank = document.createElement("div");
  bank.className = "secureMemoBank";
  items.forEach((item, index) => bank.appendChild(memoContent(item, index)));
  section.appendChild(bank);
}

function memoEnglish() {
  return /^en(?:-|$)/i.test(currentQuiz?.contentLocale || "");
}

function renderDropdown(section, question) {
  renderMemoBank(section, question, question.options || []);
  const select = document.createElement("select");
  if (question.audioAnswerMode === "audio-only") select.setAttribute("aria-label", assessmentContentLabels(currentQuiz?.contentLocale).answer);
  select.name = `q_${question.id}`;
  const blank = document.createElement("option");
  blank.value = "";
  blank.textContent = memoEnglish() ? "Please choose …" : "Bitte auswählen …";
  select.appendChild(blank);
  (question.options || []).forEach((option, index) => {
    const node = document.createElement("option");
    node.value = option.id;
    node.textContent = question.audioAnswerMode === "audio-only" ? memoLabel(index) : option.text || "Antwort";
    select.appendChild(node);
  });
  section.appendChild(select);
}

function renderGapfill(section, question) {
  const wrap = document.createElement("div");
  wrap.className = "secureGapText";
  let gapIndex = 0;
  (question.segments || []).forEach(segment => {
    if (segment.type === "text") {
      const text = document.createElement("span");
      text.innerHTML = formatMathText(segment.text || "");
      wrap.appendChild(text);
      return;
    }
    const input = document.createElement("input");
    input.type = "text";
    input.className = "secureGap";
    input.dataset.gapIndex = String(gapIndex++);
    input.dataset.gapId = segment.id || "";
    input.autocomplete = "off";
    input.setAttribute("aria-label", `Lücke ${gapIndex}`);
    wrap.appendChild(input);
  });
  section.appendChild(wrap);
}

function renderMatching(section, question) {
  renderMemoBank(section, question, question.rightItems || []);
  (question.leftItems || []).forEach(left => {
    const row = document.createElement("div");
    row.className = "secureMatchingRow";
    const label = document.createElement("strong");
    label.textContent = left.text;
    const select = document.createElement("select");
    select.dataset.leftId = left.id;
    select.setAttribute("aria-label", left.text);
    const blank = document.createElement("option");
    blank.value = "";
    blank.textContent = memoEnglish() ? "Match …" : "Zuordnen …";
    select.appendChild(blank);
    (question.rightItems || []).forEach((right, index) => {
      const option = document.createElement("option");
      option.value = right.id;
      option.textContent = question.audioAnswerMode === "audio-only" ? memoLabel(index) : right.text;
      select.appendChild(option);
    });
    row.append(label, select);
    section.appendChild(row);
  });
}

function moveOrderItem(button, direction) {
  const item = button.closest(".secureOrderItem");
  const list = item?.parentElement;
  if (!item || !list) return;
  if (direction < 0 && item.previousElementSibling) list.insertBefore(item, item.previousElementSibling);
  if (direction > 0 && item.nextElementSibling) list.insertBefore(item.nextElementSibling, item);
  item.closest(".secureQuestion").dataset.orderingTouched = "1";
  onAnswerChanged();
}

function renderOrdering(section, question) {
  const list = document.createElement("div");
  list.className = "secureOrderList";
  (question.items || []).forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "secureOrderItem";
    row.dataset.itemId = item.id;
    const text = document.createElement("span");
    text.textContent = item.text;
    const itemLabel = question.audioAnswerMode === "audio-only" ? memoLabel(index) : item.text;
    const up = document.createElement("button");
    up.type = "button";
    up.textContent = "↑";
    up.setAttribute("aria-label", `${itemLabel} ${memoEnglish() ? "up" : "nach oben"}`);
    up.addEventListener("click", () => moveOrderItem(up, -1));
    const down = document.createElement("button");
    down.type = "button";
    down.textContent = "↓";
    down.setAttribute("aria-label", `${itemLabel} ${memoEnglish() ? "down" : "nach unten"}`);
    down.addEventListener("click", () => moveOrderItem(down, 1));
    row.append(question.audioAnswerMode === "audio-only" ? memoContent(item, index) : text, up, down);
    list.appendChild(row);
  });
  const confirm = document.createElement("button");
  confirm.type = "button";
  confirm.className = "button secondary secureConfirmOrder";
  confirm.textContent = "Reihenfolge bestätigen";
  confirm.addEventListener("click", () => {
    section.dataset.orderingTouched = "1";
    onAnswerChanged();
  });
  section.append(list, confirm);
}

function renderGrouping(section, question) {
  (question.items || []).forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "secureGroupingRow";
    const label = document.createElement("strong");
    label.textContent = item.text;
    const select = document.createElement("select");
    select.dataset.itemId = item.id;
    select.setAttribute("aria-label", question.audioAnswerMode === "audio-only" ? memoLabel(index) : item.text);
    const blank = document.createElement("option");
    blank.value = "";
    blank.textContent = memoEnglish() ? "Choose group …" : "Gruppe wählen …";
    select.appendChild(blank);
    (question.groups || []).forEach(group => {
      const option = document.createElement("option");
      option.value = group.id;
      option.textContent = group.name;
      select.appendChild(option);
    });
    row.append(question.audioAnswerMode === "audio-only" ? memoContent(item, index) : label, select);
    section.appendChild(row);
  });
}

function tokenizeWords(text) {
  const pieces = String(text || "").split(/([\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*)/gu).filter(Boolean);
  let wordIndex = 0;
  return pieces.map(piece => {
    const isWord = /[\p{L}\p{N}]/u.test(piece[0] || "");
    return { text: piece, isWord, wordIndex: isWord ? wordIndex++ : null };
  });
}

function renderMarkwords(section, question) {
  const wrap = document.createElement("div");
  wrap.className = "secureMarkPassage";
  const groups = (question.markGroups || []).filter(group => group.name && ["blue", "orange", "green", "purple"].includes(group.color));
  let activeColor = groups[0]?.color || "";
  if (groups.length) {
    const palette = document.createElement("div");
    palette.className = "markColorPalette";
    groups.forEach(group => {
      const choice = document.createElement("button");
      choice.type = "button";
      choice.className = `markColorChoice markColor-${group.color}`;
      choice.textContent = group.name;
      choice.setAttribute("aria-pressed", String(activeColor === group.color));
      choice.addEventListener("click", () => {
        activeColor = group.color;
        palette.querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed", String(button === choice)));
      });
      palette.appendChild(choice);
    });
    section.appendChild(palette);
  }
  tokenizeWords(question.passage).forEach(token => {
    if (!token.isWord) {
      wrap.appendChild(document.createTextNode(token.text));
      return;
    }
    const button = document.createElement("button");
    button.type = "button";
    button.className = "secureWord";
    button.dataset.wordIndex = String(token.wordIndex);
    button.dataset.originalWord = token.text;
    button.textContent = token.text;
    button.addEventListener("click", () => {
      if (groups.length) {
        const color = button.dataset.markColor === activeColor ? "" : activeColor;
        button.dataset.markColor = color;
        button.classList.toggle("selected", Boolean(color));
        const name = groups.find(group => group.color === color)?.name;
        button.textContent = token.text + (name ? ` (${name})` : "");
        button.setAttribute("aria-label", button.textContent);
      } else button.classList.toggle("selected");
      button.setAttribute("aria-pressed", button.classList.contains("selected") ? "true" : "false");
      onAnswerChanged();
    });
    wrap.appendChild(button);
  });
  section.appendChild(wrap);
}

function renderQuestion(question, index) {
  const section = questionShell(question, index);
  if (question.type === "single") renderOptions(section, question, false);
  else if (question.type === "multi") renderOptions(section, question, true);
  else if (question.type === "dropdown") renderDropdown(section, question);
  else if (question.type === "truefalse") {
    const contentLabels = assessmentContentLabels(currentQuiz?.contentLocale);
    renderOptions(section, { ...question, options: [{ id: "true", text: contentLabels.trueLabel }, { id: "false", text: contentLabels.falseLabel }] }, false);
  } else if (question.type === "text") {
    const input = document.createElement("textarea");
    input.name = `q_${question.id}`;
    input.rows = 4;
    input.placeholder = "Antwort eingeben";
    section.appendChild(input);
  } else if (question.type === "number") {
    const input = document.createElement("input");
    input.type = "text";
    input.inputMode = "decimal";
    input.name = `q_${question.id}`;
    input.placeholder = question.unit ? `Ergebnis in ${question.unit}` : "Ergebnis";
    section.appendChild(input);
  } else if (question.type === "gapfill") renderGapfill(section, question);
  else if (question.type === "matching") renderMatching(section, question);
  else if (question.type === "ordering") renderOrdering(section, question);
  else if (question.type === "grouping") renderGrouping(section, question);
  else if (question.type === "markwords") renderMarkwords(section, question);
  return section;
}

function collectQuestionAnswer(question, section) {
  if (!section) return null;
  if (["single", "truefalse"].includes(question.type)) return section.querySelector("input:checked")?.value || "";
  if (question.type === "multi") return [...section.querySelectorAll("input:checked")].map(input => input.value);
  if (["text", "number", "dropdown"].includes(question.type)) return section.querySelector("textarea,input,select")?.value || "";
  if (question.type === "gapfill") return [...section.querySelectorAll(".secureGap")].map(input => input.value);
  if (question.type === "matching") return Object.fromEntries([...section.querySelectorAll("select[data-left-id]")].map(select => [select.dataset.leftId, select.value]));
  if (question.type === "ordering") return [...section.querySelectorAll(".secureOrderItem")].map(item => item.dataset.itemId);
  if (question.type === "grouping") return Object.fromEntries([...section.querySelectorAll("select[data-item-id]")].map(select => [select.dataset.itemId, select.value]));
  if (question.type === "markwords") {
    const marked = [...section.querySelectorAll(".secureWord.selected")];
    return (question.markGroups || []).length ? Object.fromEntries(marked.map(button => [button.dataset.wordIndex, button.dataset.markColor])) : marked.map(button => button.dataset.wordIndex);
  }
  return null;
}

function collectAnswers() {
  return Object.fromEntries(currentPaper.map(question => [
    question.id,
    collectQuestionAnswer(question, document.querySelector(`.secureQuestion[data-qid="${CSS.escape(question.id)}"]`))
  ]));
}


function secureAnswerIsComplete(question, value) {
  const section = document.querySelector(`.secureQuestion[data-qid="${CSS.escape(question.id)}"]`);
  return answerIsComplete(question, value, { orderingTouched: section?.dataset.orderingTouched === "1" });
}

function refreshProgress() {
  const answers = collectAnswers();
  const done = currentPaper.filter(question => {
    const complete = secureAnswerIsComplete(question, answers[question.id]);
    const section = document.querySelector(`.secureQuestion[data-qid="${CSS.escape(question.id)}"]`);
    if (section) section.dataset.answerState = complete ? "answered" : "open";
    return complete;
  }).length;
  const total = currentPaper.length;
  $("secureProgressText").textContent = `${done} von ${total} bearbeitet`;
  $("secureOpenText").textContent = done === total ? "Alles beantwortet ✓" : `${total - done} offen`;
  $("secureProgressFill").style.width = `${total ? Math.round(done / total * 100) : 0}%`;
  document.dispatchEvent(new Event("gradecrew:student-progress"));
}

function onAnswerChanged() {
  refreshProgress();
  saveDraft();
}

function applyDraft(draft) {
  let confirmedOrders = [];
  try {
    const stored = JSON.parse(sessionStorage.getItem(draftKey() + ":ordering") || "[]");
    if (Array.isArray(stored)) confirmedOrders = stored;
  } catch {}

  for (const question of currentPaper) {
    const value = draft?.[question.id];
    if (value == null) continue;
    const section = document.querySelector(`.secureQuestion[data-qid="${CSS.escape(question.id)}"]`);
    if (!section) continue;
    if (["single", "truefalse"].includes(question.type)) {
      const input = [...section.querySelectorAll("input")].find(node => node.value === String(value));
      if (input) input.checked = true;
    } else if (question.type === "multi") {
      const selected = new Set(Array.isArray(value) ? value.map(String) : []);
      section.querySelectorAll("input").forEach(input => { input.checked = selected.has(input.value); });
    } else if (["text", "number", "dropdown"].includes(question.type)) {
      const field = section.querySelector("textarea,input,select");
      if (field) field.value = String(value);
    } else if (question.type === "gapfill") {
      section.querySelectorAll(".secureGap").forEach((input, index) => { input.value = String(Array.isArray(value) ? value[index] || "" : ""); });
    } else if (question.type === "matching") {
      section.querySelectorAll("select[data-left-id]").forEach(select => { select.value = String(value?.[select.dataset.leftId] || ""); });
    } else if (question.type === "grouping") {
      section.querySelectorAll("select[data-item-id]").forEach(select => { select.value = String(value?.[select.dataset.itemId] || ""); });
    } else if (question.type === "ordering" && Array.isArray(value)) {
      if (confirmedOrders.includes(question.id)) section.dataset.orderingTouched = "1";
      const list = section.querySelector(".secureOrderList");
      const byId = new Map([...list.querySelectorAll(".secureOrderItem")].map(item => [item.dataset.itemId, item]));
      value.forEach(id => { const item = byId.get(String(id)); if (item) list.appendChild(item); });
    } else if (question.type === "markwords") {
      const selected = new Set(Array.isArray(value) ? value.map(String) : []);
      section.querySelectorAll(".secureWord").forEach(button => {
        const group = (question.markGroups || []).find(group => group.color === value?.[button.dataset.wordIndex]);
        const active = (question.markGroups || []).length ? Boolean(group) : selected.has(button.dataset.wordIndex);
        if ((question.markGroups || []).length) {
          button.dataset.markColor = group?.color || "";
          button.textContent = button.dataset.originalWord + (group ? ` (${group.name})` : "");
          button.setAttribute("aria-label", button.textContent);
        }
        button.classList.toggle("selected", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
    }
  }
  refreshProgress();
}

function enterAssessment(response) {
  clearTimers();
  frozenAnswers = null;
  currentAttempt = response;
  currentQuiz = response.quiz || currentQuiz;
  currentPaper = Array.isArray(response.paper) ? response.paper : [];
  if (!currentPaper.length) return showError(new Error("Der Prüfungsserver hat keine Aufgaben freigegeben."));

  $("secureRunningMeta").textContent = [currentQuiz?.subject, currentQuiz?.grade ? `Klasse ${currentQuiz.grade}` : ""].filter(Boolean).join(" · ");
  $("secureRunningTitle").textContent = currentQuiz?.title || "Test";
  const root = $("secureQuestions");
  root.replaceChildren(...currentPaper.map(renderQuestion));
  root.addEventListener("input", onAnswerChanged);
  root.addEventListener("change", onAnswerChanged);
  applyDraft(readDraft());
  showOnly("secureAssessment");
  watchRunningAssessment();

  if (response.deadlineAtMillis) {
    $("secureTimer").classList.remove("hidden");
    const serverNow = Number(response.serverNowMillis) || Date.now();
    const receivedAt = performance.now();
    const tick = () => {
      const remaining = Number(response.deadlineAtMillis) - (serverNow + performance.now() - receivedAt);
      $("secureTimerText").textContent = formatClock(remaining);
      $("secureTimer").classList.toggle("warning", remaining <= 60_000);
      if (remaining <= 0) {
        clearInterval(timerInterval);
        timerInterval = null;
        void submitAssessment(true);
      }
    };
    tick();
    timerInterval = setInterval(tick, 500);
  } else $("secureTimer").classList.add("hidden");
}

function showReceipt(receipt) {
  confirmationPending?.abort();
  clearTimers();
  clearDraft();
  const host = $("secureResult");
  host.replaceChildren();
  const icon = document.createElement("div");
  icon.className = "secureResultIcon";
  icon.textContent = "✓";
  const title = document.createElement("h1");
  title.textContent = receipt.needsReview ? "Abgabe gespeichert – Bewertung folgt" : "Abgabe gespeichert";
  const copy = document.createElement("p");
  copy.textContent = receipt.needsReview
    ? "Ein Teil deiner Antworten wird noch von deiner Lehrkraft geprüft. Du kannst diese Seite jetzt schließen."
    : "Deine Abgabe wurde serverseitig gespeichert. Du kannst diese Seite jetzt schließen.";
  host.append(icon, title, copy);

  if (!receipt.needsReview && receipt.resultMode !== "none" && Number.isFinite(Number(receipt.maxPoints))) {
    const score = document.createElement("div");
    score.className = "secureResultScore";
    score.textContent = `${Number(receipt.totalPoints) || 0} / ${Number(receipt.maxPoints) || 0} Punkte`;
    host.appendChild(score);
    const meta = document.createElement("div");
    meta.className = "secureResultMeta";
    if (Number.isFinite(Number(receipt.percent))) {
      const p = document.createElement("span");
      p.textContent = `${Number(receipt.percent)} %`;
      meta.appendChild(p);
    }
    if (receipt.grade != null) {
      const g = document.createElement("span");
      g.textContent = `Note ${receipt.grade}`;
      meta.appendChild(g);
    }
    host.appendChild(meta);
  }
  const actions = document.createElement("div");
  actions.className = "secureResultActions";
  const nextTest = document.createElement("a");
  nextTest.className = "button primary";
  nextTest.dataset.secureNewTest = "1";
  nextTest.textContent = "Neuen Test starten";
  const entry = new URL("./secure-student.html", location.href);
  entry.searchParams.set("lang", /^en(?:-|$)/i.test(document.documentElement.lang) ? "en" : "de");
  nextTest.href = entry.href;
  nextTest.className = "button secondary";
  const nextPerson = document.createElement("button");
  nextPerson.type = "button";
  nextPerson.className = "button primary";
  nextPerson.dataset.secureNextParticipant = "1";
  nextPerson.textContent = /^en(?:-|$)/i.test(document.documentElement.lang) ? "Next person" : "Nächste Person";
  const nextStatus = document.createElement("p");
  nextStatus.dataset.secureNextStatus = "1";
  nextStatus.className = "secureParticipantStatus";
  nextStatus.setAttribute("role", "status");
  nextStatus.textContent = /^en(?:-|$)/i.test(document.documentElement.lang)
    ? "Same test code. Your submission stays saved."
    : "Gleiche Testnummer. Deine Abgabe bleibt gespeichert.";
  nextPerson.addEventListener("click", async () => {
    if (nextPerson.disabled) return;
    nextPerson.disabled = true;
    nextStatus.textContent = "Abgabe wird geprüft …";
    try {
      const previous = api.readSession(quizId);
      await api.beginNextParticipant(quizId, { expectedAttemptId: previous?.attemptId });
      clearTimers();
      confirmationPending?.abort();
      const normalized = String(quizId).toUpperCase().replace(/[^A-Z0-9]/g, "");
      // Remove only the confirmed previous person's draft and transient entry.
      try {
        for (const code of new Set([quizId, normalized])) {
          const key = `gradecrew_secure_answers:v1:${code}:${previous.attemptId}`;
          sessionStorage.removeItem(key);
          sessionStorage.removeItem(key + ":ordering");
        }
        localStorage.removeItem(`gradecrew_secure_answers_persist:v1:${normalized}:${previous.attemptId}`);
        const entry = JSON.parse(sessionStorage.getItem("gradecrew.studentEntry.v1") || "null");
        if (entry?.quizId === normalized) sessionStorage.removeItem("gradecrew.studentEntry.v1");
      } catch (_) { /* A new attempt has no access to the previous draft keys. */ }
      host.replaceChildren();
      $("secureAssessmentForm").replaceChildren();
      $("secureStudentName").value = "";
      location.reload();
    } catch (error) {
      nextStatus.textContent = error.message;
      nextPerson.disabled = false;
    }
  });
  actions.append(nextPerson, nextTest);
  host.append(actions, nextStatus);
  const solutionNote = document.createElement("p");
  solutionNote.textContent = "Lösungen werden nicht automatisch mit der Abgabe freigegeben.";
  host.appendChild(solutionNote);
  showOnly("secureResult");
}

async function submitAssessment(autoSubmitted = false) {
  if (autoSubmitted) freezeAnswers();
  if (submitting) return;
  submitting = true;
  saveDraft();
  const button = $("secureSubmitBtn");
  if (button) {
    button.disabled = true;
    button.textContent = autoSubmitted ? "Test beendet – wird abgegeben …" : "Wird abgegeben …";
  }
  try {
    const response = await api.submit(quizId, frozenAnswers || collectAnswers(), { autoSubmitted });
    setConnection(true, "Sicher gespeichert");
    showReceipt(response.receipt);
  } catch (error) {
    submitting = false;
    if (button) {
      button.disabled = false;
      button.textContent = "Antworten erneut abgeben";
    }
    setConnection(error.code !== "unavailable", error.code === "unavailable" ? "Verbindung unterbrochen" : "Abgabe nicht gespeichert");
    const message = document.createElement("p");
    message.className = "secureInlineError";
    message.textContent = `${error.message}${error.reference ? ` · Fehlerkennung: ${error.reference}` : ""} Deine Antworten bleiben in diesem Tab erhalten.`;
    document.querySelector(".secureSubmit .secureInlineError")?.remove();
    $("secureSubmitBtn")?.parentElement?.appendChild(message);
  }
}

function consumeEntryName(code) {
  try {
    const raw = sessionStorage.getItem("gradecrew.studentEntry.v1");
    sessionStorage.removeItem("gradecrew.studentEntry.v1");
    if (!raw) return "";
    const saved = JSON.parse(raw);
    const normalized = String(code).toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (saved.quizId !== normalized || !Number.isFinite(saved.expiresAt) || saved.expiresAt < Date.now() || typeof saved.studentName !== "string") return "";
    return saved.studentName.trim().slice(0, 120);
  } catch (_) { return ""; }
}

async function restoreOrShowIntro(info) {
  fillIntro(info.quiz);
  const stored = api.readSession(quizId);
  const entryName = consumeEntryName(quizId);
  const name = stored?.attemptId ? stored.studentName : entryName || stored?.studentName;
  if (name) $("secureStudentName").value = name;
  if (!stored?.attemptId) {
    showOnly("secureIntro");
    return;
  }
  try {
    const response = await api.resume(quizId);
    if (!response) return showOnly("secureIntro");
    if (response.status === "submitted" && response.receipt) return showReceipt(response.receipt);
    if (response.status === "ready") return showWaiting(response);
    if (response.status === "running" && response.paper) return enterAssessment(response);
    showOnly("secureIntro");
  } catch (error) {
    if (error.code === "not-found") {
      api.clear(quizId);
      showOnly("secureIntro");
      return;
    }
    showError(error);
  }
}

$("secureStartForm")?.addEventListener("submit", async event => {
  event.preventDefault();
  const name = $("secureStudentName").value.trim();
  if (!name) return;
  const button = $("secureStartBtn");
  button.disabled = true;
  button.textContent = currentQuiz?.startMode === "teacher" ? "Wird angemeldet …" : "Test wird gestartet …";
  try {
    const response = await api.start(quizId, name);
    setConnection(true, "Verbunden");
    if (response.status === "ready") showWaiting(response);
    else if (response.status === "running" && response.paper) enterAssessment(response);
    else if (response.status === "submitted" && response.receipt) showReceipt(response.receipt);
    else showError(new Error("Der Prüfungsserver hat einen unerwarteten Status zurückgegeben."));
  } catch (error) {
    button.disabled = false;
    button.textContent = currentQuiz?.startMode === "teacher" ? "Ich bin bereit" : "Test starten";
    showError(error, { returnToIntro: true });
  }
});

$("secureAssessmentForm")?.addEventListener("submit", async event => {
  event.preventDefault();
  const form = $("secureAssessmentForm");
  if (submitting || confirmationPending || frozenAnswers || form.inert) return;
  saveDraft();
  const answers = collectAnswers();
  const open = currentPaper.filter(question => !secureAnswerIsComplete(question, answers[question.id])).length;
  const confirmation = new AbortController();
  confirmationPending = confirmation;
  let approved;
  try {
    approved = await requestStudentSubmitConfirmation("", {
      signal: confirmation.signal, answered: currentPaper.length - open, open
    });
  } finally {
    if (confirmationPending === confirmation) confirmationPending = null;
  }
  if (!approved || frozenAnswers || form.inert || submitting || $("secureAssessment").classList.contains("hidden")) return;
  void submitAssessment(false);
});

document.addEventListener("gradecrew:assessment-deadline", () => confirmationPending?.abort());

addEventListener("online", () => setConnection(true, "Verbunden"));
addEventListener("offline", () => setConnection(false, "Offline"));
addEventListener("beforeunload", saveDraft);

function guardParticipantIdentity() {
  if (!quizId) return true;
  try { api.readSession(quizId); }
  catch (error) {
    if (error.code !== "session-replaced") return false;
    clearTimers();
    confirmationPending?.abort();
    submitting = true;
    frozenAnswers = null;
    currentPaper = [];
    currentAttempt = null;
    $("secureAssessmentForm").inert = true;
    $("secureAssessmentForm").replaceChildren();
    $("secureResult").replaceChildren();
    $("secureStudentName").value = "";
    $("secureWaitingName").textContent = "";
    showError(error);
    return false;
  }
  return true;
}
addEventListener("storage", event => {
  const normalized = String(quizId).toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (event.key === `gradecrew_secure_assessment:v2:${normalized}` || event.key === null) guardParticipantIdentity();
});
// A cached/hidden page must not paint an old pupil's result on return.
addEventListener("pagehide", () => document.documentElement.classList.add("secureIdentityPaused"));
addEventListener("pageshow", () => {
  guardParticipantIdentity();
  document.documentElement.classList.remove("secureIdentityPaused");
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") document.documentElement.classList.add("secureIdentityPaused");
  else {
    guardParticipantIdentity();
    document.documentElement.classList.remove("secureIdentityPaused");
  }
});


$("secureJoinForm")?.addEventListener("submit", event => {
  event.preventDefault();
  const input = $("secureJoinCode");
  const code = input.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length < 4 || code.length > 16) {
    $("secureJoinError").textContent = code ? "Der Testcode ist ungültig. Bitte prüfe ihn mit deiner Lehrkraft." : "Bitte gib den Testcode deiner Lehrkraft ein.";
    input.setAttribute("aria-invalid", "true");
    input.focus();
    return;
  }
  const nameInput = $("secureJoinName");
  const studentName = nameInput.value.trim();
  input.removeAttribute("aria-invalid");
  if (!studentName || studentName.length > 120) {
    $("secureJoinError").textContent = "Bitte gib deinen Namen ein (höchstens 120 Zeichen).";
    nameInput.setAttribute("aria-invalid", "true");
    nameInput.focus();
    return;
  }
  nameInput.removeAttribute("aria-invalid");
  try {
    sessionStorage.setItem("gradecrew.studentEntry.v1", JSON.stringify({ quizId: code, studentName, expiresAt: Date.now() + 15 * 60 * 1000 }));
  } catch (_) {
    $("secureJoinError").textContent = "Dein Browser konnte die Eingabe nicht übernehmen. Bitte versuche es erneut oder nutze den direkten Testlink deiner Lehrkraft.";
    return;
  }
  const target = new URL("./secure-student.html", location.href);
  target.search = "";
  target.hash = "";
  target.searchParams.set("test", code);
  target.searchParams.set("lang", /^en(?:-|$)/i.test(document.documentElement.lang) ? "en" : "de");
  location.href = target.href;
});

async function bootstrap() {
  if (!quizId) {
    setConnection(navigator.onLine, "Schülerzugang");
    showOnly("secureJoin");
    return;
  }
  const normalizedCode = quizId.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (normalizedCode.length < 4 || normalizedCode.length > 16) {
    showError(new Error("Der Testcode ist ungültig."), { retry: false });
    return;
  }
  setConnection(navigator.onLine, navigator.onLine ? "Prüfungsserver wird geprüft …" : "Offline");
  try {
    const info = await api.getInfo(quizId);
    if (info.sessionRunChanged) { location.reload(); return; }
    setConnection(true, "Verbunden");
    await restoreOrShowIntro(info);
  } catch (error) {
    setConnection(false, "Nicht verbunden");
    showError(error);
  }
}

void bootstrap();
