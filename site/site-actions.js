// Registers this page's operations with the agent runtime.
import { App } from "./js/app.js";
import { DOCUMENTS } from "./js/letter.js";
import { COMPARE_NAMES, LIST_SPELLINGS } from "./js/shared-actions.js";

const PAGE_STATE = {
  name: "get_page_state",
  description: "Read the comparison now shown on this page, the chosen document types and whether a letter is there. Call it when the visitor refers to the page, such as 'these names' or 'my result'. Changes nothing.",
  effect: "read",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  execute: () => App.page.getState(),
};

const FILL_LETTER = {
  name: "fill_letter",
  description: "Write the explanation letter into the page, replacing a letter that is there. Call it only when the visitor asks for a letter, after website_compare_names. The browser asks the visitor to confirm. The site refuses when a letter change has no known rule. Nothing is sent to anyone.",
  // "irreversible" makes the browser show the names and ask first: a letter the visitor
  // edited would be lost.
  effect: "irreversible",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["firstName", "firstDocument", "secondName", "secondDocument"],
    properties: {
      firstName: { type: "string", minLength: 1, maxLength: 80, description: "The name exactly as in the first document." },
      firstDocument: { type: "string", enum: [...DOCUMENTS], description: "The first document." },
      secondName: { type: "string", minLength: 1, maxLength: 80, description: "The name exactly as in the second document." },
      secondDocument: { type: "string", enum: [...DOCUMENTS], description: "The second document." },
      recipient: { type: "string", maxLength: 80, description: "Who the letter is for, such as Admissions office. Leave out if unknown." },
    },
  },
  execute: (args) => App.page.draftLetter(args),
};

export function registerActions(actions) {
  for (const action of [PAGE_STATE, COMPARE_NAMES, LIST_SPELLINGS, FILL_LETTER]) actions.register(action);
}
