// A made-up scholarship office. It asks NameBridge, on another origin, about two names.
import { ActionBridgeClient } from "./runtime/action-transport.js";
import { NAMEBRIDGE } from "./config.js";

const $ = (selector) => document.querySelector(selector);
const HEADLINES = {
  same: "The spelling is the same.",
  explained: "The spelling rules explain every difference.",
  check: "Some of this needs a check by a person.",
  different: "Spelling rules do not explain the difference.",
};

/** Ask NameBridge's shared check through its action bridge. No AI key is needed. */
export async function askNameBridge(firstName, secondName) {
  const client = new ActionBridgeClient(`${NAMEBRIDGE}/bridge/action-bridge.html`, "NameBridge");
  try {
    await client.connect();
    return await client.request("execute", { name: "compare_names", args: { firstName, secondName }, requestId: crypto.randomUUID() });
  } finally {
    client.dispose();
  }
}

class Page {
  start() {
    $("#application").addEventListener("submit", (event) => { event.preventDefault(); this.check(); });
    $("#allow").addEventListener("click", () => $("#consent").close("allow"));
    $("#decline").addEventListener("click", () => $("#consent").close("decline"));
  }

  getState() {
    return { passportName: $("#passport-name").value.trim(), diplomaName: $("#diploma-name").value.trim(), status: $("#status").textContent };
  }

  /** Show exactly what goes to which site, and wait for the applicant's answer. */
  consent(names) {
    const dialog = $("#consent");
    $("#consent-origin").textContent = NAMEBRIDGE;
    $("#consent-data").textContent = `${names.passportName}\n${names.diplomaName}`;
    dialog.returnValue = "decline";
    dialog.showModal();
    return new Promise((resolve) => dialog.addEventListener("close", () => resolve(dialog.returnValue === "allow"), { once: true }));
  }

  async check() {
    const names = this.getState();
    $("#details").replaceChildren();
    if (!names.passportName || !names.diplomaName) return this.status("Type both names first.", "stop");
    if (names.passportName === names.diplomaName) return this.status("The names match. Nothing to check.", "good");
    if (!await this.consent(names)) return this.status("You did not allow the check. NameBridge was not contacted. Our office will check the names by hand.", "stop");
    this.status("Asking NameBridge…", "");
    let result;
    try {
      result = await askNameBridge(names.passportName, names.diplomaName);
    } catch {
      return this.status("NameBridge did not answer. Our office will check the names by hand.", "stop");
    }
    // The answer comes from another site, so only known values are used, as plain text.
    if (!result?.ok) return this.status(String(result?.reason ?? "NameBridge gave no answer.").slice(0, 300), "stop");
    const headline = HEADLINES[result.verdict];
    if (!headline) return this.status("NameBridge gave an answer this page does not understand.", "stop");
    this.status(headline, result.verdict === "explained" || result.verdict === "same" ? "good" : "stop");
    const notes = [...(result.rules ?? []).map((r) => `${r.first || "–"} / ${r.second || "–"}: ${r.note}`), ...(result.warnings ?? []), result.limit];
    for (const note of notes.slice(0, 20)) {
      const item = document.createElement("li");
      item.textContent = String(note).slice(0, 300);
      $("#details").append(item);
    }
  }

  status(text, kind) {
    $("#status").textContent = text;
    $("#status").dataset.kind = kind;
  }
}

export class App {
  static page = new Page();
}
App.page.start();
