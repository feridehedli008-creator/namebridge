// A very small stand-in for the page, so the real page code can run in Node.
class MiniElement {
  constructor(tag = "div") { this.tag = tag; this.children = []; this.dataset = {}; this.value = ""; this.textContent = ""; this.hidden = false; this.handlers = {}; }
  append(...items) { this.children.push(...items); }
  replaceChildren(...items) { this.children = items; }
  setAttribute(name, value) { this[name] = value; }
  addEventListener(name, handler) { this.handlers[name] = handler; }
  fire(name) { return this.handlers[name]({ preventDefault() {} }); }
  focus() {}
  select() {}
  get firstChild() { return this.children[0]; }
}
const elements = new Map();
export const element = (selector) => {
  if (!elements.has(selector)) elements.set(selector, new MiniElement());
  return elements.get(selector);
};
globalThis.document = { URL: "http://127.0.0.1:8080/", querySelector: element, createElement: (tag) => new MiniElement(tag) };
