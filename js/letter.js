// The explanation letter. It is a fixed template filled with the comparison, so no AI
// writes any fact in it.
import { compareNames, SOURCES } from "./names.js";

export const DOCUMENTS = ["passport", "identity card", "birth certificate", "diploma", "transcript", "language test certificate", "bank statement", "work record", "other document"];

const ONE_LINE = /^[^\n\r<>]*$/u;

/** Check a letter request. Returns {ok:false, reason, field} or {ok:true, comparison}. */
export function checkLetter({ firstName, firstDocument, secondName, secondDocument, recipient = "" }) {
  if (!DOCUMENTS.includes(firstDocument)) return { ok: false, field: "firstDocument", reason: "Choose the first document." };
  if (!DOCUMENTS.includes(secondDocument)) return { ok: false, field: "secondDocument", reason: "Choose the second document." };
  if (typeof recipient !== "string" || recipient.length > 80 || !ONE_LINE.test(recipient)) return { ok: false, field: "recipient", reason: "Write who the letter is for in one line, up to 80 characters." };
  const comparison = compareNames(firstName, secondName);
  if (!comparison.ok) return { ...comparison, field: "firstName" };
  if (comparison.verdict === "same") return { ok: false, field: "secondName", reason: "The two spellings are the same, so there is nothing to explain." };
  if (comparison.verdict === "different" || comparison.unexplainedLetters > 0) {
    return { ok: false, field: "secondName", reason: "Some letters have no spelling rule behind them, so NameBridge will not write this letter. Ask the office that issued the document to correct it or confirm your name." };
  }
  return { ok: true, comparison };
}

const show = (text) => (text ? text : "nothing");

/** Write the letter. Returns {ok:false, reason} or {ok:true, text}. */
export function writeLetter(request) {
  const checked = checkLetter(request);
  if (!checked.ok) return checked;
  const { comparison: c } = checked;
  const same = request.firstDocument === request.secondDocument;
  const [one, two] = same ? [`first ${request.firstDocument}`, `second ${request.secondDocument}`] : [request.firstDocument, request.secondDocument];
  const lines = [
    request.recipient?.trim() ? `To: ${request.recipient.trim()}` : "To whom it may concern",
    "",
    "Subject: Different spellings of my name",
    "",
    "My name is spelled differently in two of my documents.",
    "",
    `In my ${one}: ${c.first}`,
    `In my ${two}: ${c.second}`,
    "",
    "Both spellings are for my name. The differences come from writing it in different alphabets or without special letters:",
    "",
    ...c.rules.map((r) => `- ${show(r.first)} / ${show(r.second)}: ${r.note} Source: ${r.source === "official" ? SOURCES.official : "common habit"}.`),
  ];
  if (c.extraParts.length) lines.push(`- One document also has: ${c.extraParts.join(" ")}. This part is missing in the other document.`);
  if (c.warnings.some((w) => w.includes("different order"))) lines.push("- The parts of my name are in a different order in the two documents.");
  lines.push("", "This letter is my own statement. It explains the spelling only and is not an official certificate. I can show the original documents if you need them.", "", "Name and signature: ______________________", "Date: ______________________");
  return { ok: true, text: lines.join("\n"), verdict: c.verdict };
}
