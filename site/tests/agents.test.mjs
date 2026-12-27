// Runs the real network, runtime, actions and page code with a scripted model.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { element } from "./mini_dom.mjs";
import { ScriptedModel } from "./scripted_model.mjs";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";
import { buildToolTable, dispatchToolCall, runAgent } from "../runtime/runner.js";
import { TraceBus } from "../runtime/trace.js";

const { registerActions } = await import("../site-actions.js");
const { AssistantMount } = await import("../site.js");
const bridge = await import("../bridge/bridge-actions.js");

const BASE = "http://127.0.0.1:8080";
const SCOPE = { base: BASE, network: "name_bridge" };
const read = async (path) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), "utf8"));
const config = await read("name_bridge.network.json");
const manifest = await read("agent-manifest.json");
const network = new AgentNetwork(config, "name_bridge");
const yes = async () => true, no = async () => false;
const LETTER = { firstName: "Şəbnəm Cəfərova", firstDocument: "passport", secondName: "Shabnam Jafarova", secondDocument: "diploma", recipient: "Admissions office" };

function context(model, confirm) {
  const registry = new ActionRegistry();
  registerActions({ register: (definition) => registry.register(SCOPE, definition) });
  return { network, manifest, actions: registry, baseOrigin: BASE, displayOrigin: "127.0.0.1:8080", trace: new TraceBus(), isTop: true, frontMan: network.findFrontMan(), history: [], llm: model, confirmWebsiteActions: confirm };
}
const toolOf = async (ctx, agent, name) => (await buildToolTable(ctx, network.getAgentSpec(agent), [], null)).toolByName.get(name);

test("the network is valid and has a front agent and a specialist", () => {
  assert.deepEqual(validateNetwork(network).errors, []);
  assert.equal(network.findFrontMan(), "name_guide");
  assert.equal(manifest.peer_policy.mode, "closed");
});

test("the front agent calls the checker and gets the real result", async (t) => {
  const model = new ScriptedModel([
    { tool: "website_compare_names", arguments: { firstName: "Əhədli", secondName: "Ehedli" } },
    { text: "This could be the same name." },
  ]);
  const ctx = context(model, yes);
  const answer = await runAgent(ctx, ctx.frontMan, "Same name?", null, []);
  const receipt = model.toolResults(1)[0];
  assert.equal(receipt.status, "succeeded");
  assert.equal(receipt.result.verdict, "explained");
  assert.match(answer.text, /could be/);
  const sent = model.calls[0];
  const size = sent.messages[0].content.length + JSON.stringify(sent.tools).length;
  t.diagnostic(`One model call sends ${size} characters`);
  assert.ok(size < 16000);
});

test("only the letter agent can change the page", async () => {
  const ctx = context(new ScriptedModel([]), yes);
  assert.equal(await toolOf(ctx, "name_guide", "website_fill_letter"), undefined);
  assert.ok(await toolOf(ctx, "letter_writer", "website_fill_letter"));
});

test("the letter needs the visitor's yes", async () => {
  const declined = context(new ScriptedModel([]), no);
  const receipt = await dispatchToolCall(declined, await toolOf(declined, "letter_writer", "website_fill_letter"), LETTER, null, []);
  assert.equal(receipt.status, "cancelled");
  assert.equal(element("#letter-text").value, "");
  const approved = context(new ScriptedModel([]), yes);
  const done = await dispatchToolCall(approved, await toolOf(approved, "letter_writer", "website_fill_letter"), LETTER, null, []);
  assert.equal(done.result.ok, true);
  assert.match(element("#letter-text").value, /In my passport: Şəbnəm Cəfərova/);
  assert.match(element("#letter-text").value, /not an official certificate/);
});

test("the dialog shows the real names, and a bad request gets a reason and no dialog", () => {
  const item = (args) => ({ action: "fill_letter", origin: BASE, effect: "irreversible", arguments: args });
  const content = AssistantMount.dialogContent(item(LETTER));
  assert.equal(content.details["Name in the passport"], LETTER.firstName);
  assert.equal(content.refusal, undefined);
  for (const change of [{ secondName: "Aysel Quliyeva" }, { secondName: LETTER.firstName }, { recipient: "a\nb" }]) {
    assert.ok(AssistantMount.dialogContent(item({ ...LETTER, ...change })).refusal);
  }
});

test("the letter disappears when the names change", () => {
  element("#first-name").value = "Orxan"; element("#second-name").value = "Orkhan";
  element("#compare-form").fire("submit");
  assert.equal(element("#letter-output").hidden, true);
  assert.equal(element("#verdict").textContent, "This could be the same name");
});

test("other sites get the two checks and nothing from the page", () => {
  const shared = [];
  bridge.registerActions({ register: (d) => shared.push(d) });
  assert.deepEqual(shared.map((d) => d.name), ["compare_names", "list_spellings"]);
  assert.ok(shared.every((d) => d.effect === "read" && d.availability === "bridge"));
});
