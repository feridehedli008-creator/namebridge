import { App } from "./app.js";

export function registerActions(actions) {
  actions.register({
    name: "get_application",
    description: "Read the two names typed in the application form and the last check result. Call it before answering about the applicant's names. Changes nothing.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => App.page.getState(),
  });
}
