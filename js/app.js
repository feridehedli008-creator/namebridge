// The page. Buttons, forms and the assistant all use the same methods of App.page.
import { compareNames, display, listSpellings, SOUNDS, SOURCES } from "./names.js";
import { checkLetter, DOCUMENTS, writeLetter } from "./letter.js";

const $ = (selector) => document.querySelector(selector);

/** Make an element with a class and plain text. Text is never read as HTML. */
function make(tag, className = "", text = "") {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

const sentenceCase = (text) => text.charAt(0).toUpperCase() + text.slice(1);

class Page {
  constructor() {
    this.comparison = null;
    this.letter = "";
    this.documents = { first: "passport", second: "diploma" };
  }

  start() {
    for (const [id, value] of [["#first-document", "passport"], ["#second-document", "diploma"]]) {
      for (const name of DOCUMENTS) {
        const option = make("option", "", sentenceCase(name));
        option.value = name;
        option.selected = name === value;
        $(id).append(option);
      }
    }
    $("#compare-form").addEventListener("submit", (event) => { event.preventDefault(); this.compareFromForm(); });
    $("#example").addEventListener("click", () => {
      $("#first-name").value = "Şəbnəm Cəfərova";
      $("#second-name").value = "Shabnam Jafarova";
      this.compareFromForm();
    });
    $("#spellings-form").addEventListener("submit", (event) => { event.preventDefault(); this.showSpellings($("#native-name").value); });
    $("#letter-form").addEventListener("submit", (event) => { event.preventDefault(); this.letterFromForm(); });
    $("#copy-letter").addEventListener("click", () => this.copyLetter());
    $("#print-letter").addEventListener("click", () => window.print());
    this.showRules();
  }

  /** What the assistant can read about this page. */
  getState() {
    return {
      comparison: this.comparison,
      documents: { ...this.documents },
      letterOnPage: Boolean(this.letter),
      documentTypes: [...DOCUMENTS],
      sources: { ...SOURCES },
    };
  }

  compareFromForm() {
    const result = compareNames($("#first-name").value, $("#second-name").value);
    if (!result.ok) { this.fail("#compare-error", result.reason); $("#result").hidden = true; this.comparison = null; return; }
    this.fail("#compare-error", "");
    // A letter about other names must not stay on the page.
    if (this.letter && (this.comparison?.first !== result.first || this.comparison?.second !== result.second)) {
      this.letter = "";
      $("#letter-output").hidden = true;
    }
    this.documents = { first: $("#first-document").value, second: $("#second-document").value };
    this.comparison = result;
    this.showComparison(result);
  }

  letterFromForm() {
    const result = this.draftLetter({
      firstName: $("#first-name").value, firstDocument: $("#first-document").value,
      secondName: $("#second-name").value, secondDocument: $("#second-document").value,
      recipient: $("#recipient").value,
    });
    if (!result.ok) return;
    $("#letter-text").setSelectionRange(0, 0);
    $("#letter-text").focus();
    $("#letter-text").scrollTop = 0;
  }

  checkLetter(request) { return checkLetter(request); }

  /** Write the letter into the page. It replaces the letter that was there. */
  draftLetter(request) {
    const result = writeLetter(request);
    if (!result.ok) { this.fail("#letter-error", result.reason); return result; }
    this.fail("#letter-error", "");
    // Keep the form in step when the assistant wrote the letter.
    $("#first-name").value = request.firstName;
    $("#second-name").value = request.secondName;
    $("#first-document").value = request.firstDocument;
    $("#second-document").value = request.secondDocument;
    $("#recipient").value = request.recipient ?? "";
    this.compareFromForm();
    this.letter = result.text;
    $("#letter-text").value = result.text;
    $("#letter-output").hidden = false;
    return { ok: true, message: "The letter is on the page, in the section called Explanation letter. The visitor can edit, copy or print it.", letter: result.text };
  }

  showSpellings(name) {
    const result = listSpellings(name);
    const list = $("#spellings");
    list.replaceChildren();
    this.fail("#spellings-error", result.ok ? "" : result.reason);
    if (!result.ok) return;
    for (const item of result.spellings) {
      const row = make("div", "spelling");
      row.append(make("dt", "", item.spelling), make("dd", "", `${item.title}. ${item.why}`));
      list.append(row);
    }
  }

  showComparison(result) {
    const section = $("#result");
    section.hidden = false;
    section.dataset.verdict = result.verdict;
    $("#verdict").textContent = result.headline;
    const bridge = $("#bridge");
    bridge.replaceChildren();
    for (const part of result.parts) {
      const row = make("div", "part");
      row.setAttribute("role", "img");
      row.setAttribute("aria-label", `${display(part.first)} and ${display(part.second)}`);
      part.steps.forEach((step, index) => {
        const column = make("span", `step ${step.kind}`);
        const upper = index === 0 ? display : (text) => text;
        column.append(make("span", "letter", step.first ? upper(step.first) : "–"), make("span", "link"), make("span", "letter", step.second ? upper(step.second) : "–"));
        row.append(column);
      });
      bridge.append(row);
    }
    const warnings = $("#warnings");
    warnings.replaceChildren(...[...result.warnings, result.limit].map((text) => make("li", "", text)));
    const rules = $("#rules-used");
    rules.replaceChildren();
    $("#rules-used-block").hidden = result.rules.length === 0;
    for (const rule of result.rules) {
      const row = make("tr");
      const change = make("td", "change", `${rule.first || "–"} / ${rule.second || "–"}`);
      const source = make("td");
      source.append(make("span", `source ${rule.source}`, rule.source === "official" ? "Passport standard" : "Common habit"));
      row.append(change, make("td", "", rule.note), source);
      rules.append(row);
    }
  }

  showRules() {
    const body = $("#all-rules");
    for (const sound of SOUNDS) {
      const row = make("tr");
      row.append(make("th", "change", sound.letters.join(" ")), make("td", "", sound.official.join(", ") || "No rule"), make("td", "", sound.common.join(", ") || "–"));
      row.firstChild.scope = "row";
      body.append(row);
    }
  }

  async copyLetter() {
    try {
      await navigator.clipboard.writeText($("#letter-text").value);
      $("#copy-status").textContent = "Letter copied.";
    } catch {
      $("#letter-text").select();
      $("#copy-status").textContent = "The browser blocked copying. The text is selected, so press Ctrl+C.";
    }
  }

  fail(selector, reason) {
    $(selector).textContent = reason;
    $(selector).hidden = !reason;
  }
}

export class App {
  static page = new Page();
}
App.page.start();
