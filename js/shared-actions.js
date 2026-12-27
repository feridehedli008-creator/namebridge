// The two reads that this page and other sites share. They only run the name engine on
// the arguments, so they can never return anything a visitor typed on the page.
import { compareNames, listSpellings } from "./names.js";

const NAME = { type: "string", minLength: 1, maxLength: 80 };

export const COMPARE_NAMES = {
  name: "compare_names",
  description: "Compare two spellings of a person's name, exactly as written in two documents. Returns the verdict (same, explained, check or different), the letter rules behind each change, warnings and the limit of the check. Call it every time before saying whether two spellings can be one name. Changes nothing.",
  effect: "read",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["firstName", "secondName"],
    properties: {
      firstName: { ...NAME, description: "The name as written in the first document." },
      secondName: { ...NAME, description: "The name as written in the second document." },
    },
  },
  execute: ({ firstName, secondName }) => {
    const result = compareNames(firstName, secondName);
    if (!result.ok) return result;
    // The letter by letter steps are only for drawing on the page.
    return { ...result, parts: result.parts.map(({ first, second, endingChanged }) => ({ first, second, endingChanged })) };
  },
};

export const LIST_SPELLINGS = {
  name: "list_spellings",
  description: "List the usual ways a name in Azerbaijani or Turkish letters is rewritten in other documents, with the reason for each. Call it when someone wants to know how else a name could be spelled. Changes nothing.",
  effect: "read",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["name"],
    properties: { name: { ...NAME, description: "The name in its own Azerbaijani or Turkish letters." } },
  },
  execute: ({ name }) => listSpellings(name),
};
