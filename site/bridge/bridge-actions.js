// The reads NameBridge shares with every other site. Each runs in a hidden frame on this
// site's origin and works only on the arguments it gets.
import { COMPARE_NAMES, LIST_SPELLINGS } from "../js/shared-actions.js";

export function registerActions(actions) {
  for (const action of [COMPARE_NAMES, LIST_SPELLINGS]) {
    actions.register({ ...action, availability: "bridge", callerOrigins: ["*"] });
  }
}
