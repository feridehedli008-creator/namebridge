// The name engine. Pure functions: no page, no network, no AI.
// The page, the assistant and other sites (through the bridge) all call this file.

/** Where a rule comes from. "official" is ICAO Doc 9303, the passport standard. */
export const SOURCES = {
  official: "ICAO Doc 9303 Part 3, Section 6 (8th edition, 2021)",
  common: "Common spelling habit, not an official rule",
};

/**
 * One entry per sound. `letters` are the letters that write the sound exactly.
 * `official` spellings are recommended by ICAO Doc 9303, `common` ones are only habits.
 */
export const SOUNDS = [
  { id: "ə", letters: ["ə", "ә"], official: [], common: ["a", "e", "ae", "ä", "а", "е", "э", "я"],
    note: "Ə is not in the ICAO tables, so offices choose A, E or AE themselves." },
  { id: "x", letters: ["x", "х"], official: ["kh"], common: ["h"],
    note: "Cyrillic Х becomes KH in passports. Many people write H." },
  { id: "h", letters: ["h", "һ"], official: [], common: ["г", "g", "х", "kh"],
    note: "Russian has no H, so it writes Г or Х. Those later become G or KH." },
  { id: "q", letters: ["q"], official: [], common: ["g", "k", "gh", "г", "к"],
    note: "Q is often written as G or K, because English and Russian use Q differently." },
  { id: "ğ", letters: ["ğ", "ғ"], official: ["g"], common: ["gh", "г"],
    note: "The passport rule for Ğ is G. GH is a common way to show the sound." },
  { id: "c", letters: ["c", "ҹ"], official: [], common: ["j", "dj", "dzh", "дж"],
    note: "Azerbaijani and Turkish C sounds like English J. Russian writes ДЖ, which becomes DZH." },
  { id: "ç", letters: ["ç", "ч"], official: ["c", "ch"], common: ["tch"],
    note: "Ç becomes C when the mark is dropped, and CH through Cyrillic Ч." },
  { id: "ş", letters: ["ş", "ш"], official: ["s", "sh"], common: ["sch"],
    note: "Ş becomes S when the mark is dropped, and SH through Cyrillic Ш." },
  { id: "ı", letters: ["ı", "ы"], official: ["i", "y"], common: ["и"],
    note: "I without a dot becomes I in passports. Cyrillic Ы becomes Y." },
  { id: "i", letters: ["i", "и"], official: [], common: ["y", "ы"],
    note: "Some offices write the I sound as Y." },
  { id: "y", letters: ["y", "й", "ј"], official: ["i", "j"], common: ["и"],
    note: "Cyrillic Й becomes I in passports, and Ј becomes J." },
  { id: "j", letters: ["j", "ж"], official: ["zh"], common: [],
    note: "Azerbaijani J is Cyrillic Ж, which becomes ZH." },
  { id: "ö", letters: ["ö", "ө"], official: ["oe", "o"], common: ["о", "е", "ё", "e"],
    note: "The passport rule for Ö is OE or O. Russian often writes Е or Ё." },
  { id: "ü", letters: ["ü", "ү"], official: ["ue", "u"], common: ["у", "ю", "iu", "yu"],
    note: "The passport rule for Ü is UE, UXX or U. Russian often writes Ю, which becomes IU." },
  { id: "я", letters: ["я"], official: ["ia"], common: ["ya", "ja"],
    note: "The passport rule for Я is IA. English texts usually write YA." },
  { id: "ю", letters: ["ю"], official: ["iu"], common: ["yu", "ju"],
    note: "The passport rule for Ю is IU. English texts usually write YU." },
  { id: "ё", letters: ["ё"], official: ["e"], common: ["yo", "io", "е"],
    note: "The passport rule for Ё is E. English texts often write YO." },
  { id: "е", letters: ["е"], official: ["e"], common: ["ye"],
    note: "Cyrillic Е becomes E. English texts sometimes write YE." },
  { id: "ц", letters: ["ц"], official: ["ts"], common: ["tz", "c"],
    note: "The passport rule for Ц is TS." },
  { id: "щ", letters: ["щ"], official: ["shch"], common: ["sch", "sh"],
    note: "The passport rule for Щ is SHCH." },
  { id: "г", letters: ["г"], official: ["g"], common: ["ҝ"],
    note: "The passport rule for Russian Г is G." },
];

/** Letters that are the same letter in the two alphabets, so no rule is needed. */
const SAME_LETTER = {
  а: "a", б: "b", в: "v", г: "g", ҝ: "g", д: "d", е: "e", э: "e", з: "z", и: "i", к: "k", л: "l", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", ә: "ə", ғ: "ğ", ҹ: "c",
  һ: "h", ү: "ü", ө: "ö", ч: "ç", ш: "ş", ы: "ı", ј: "y", й: "y", ж: "j", х: "x",
};

/** Letters that may be left out: the Russian hard and soft signs. */
const SILENT = { ь: "The Russian soft sign Ь has no Latin letter, so it is left out.", ъ: "The Russian hard sign Ъ is usually left out. The passport rule is IE." };

/** Endings that change with the form of a surname. Swapping one is not a spelling rule. */
const SURNAME_ENDINGS = ["zadə", "zade", "zada", "zadeh", "заде", "oğlu", "oglu", "ogly", "ova", "eva", "yeva", "ова", "ева", "ov", "ev", "yev", "ов", "ев", "li", "lı", "lu", "lü", "ly", "ли", "лы", "beyli", "bəyli", "beyli", "ski", "skaya"];

/** Words that mean "son of" or "daughter of" and often appear in only one document. */
const PATRONYMIC_WORDS = ["oğlu", "oglu", "ogly", "oghlu", "оглы", "qızı", "qizi", "kizi", "kyzy", "gizi", "кызы"];

const LIMITS = { characters: 80, parts: 6 };
const ALLOWED = /^[a-zäçëğıöüşəёа-яҝғҹәһүөј'’ʼ`.\- ]+$/u;
const SPECIAL = /[əğışçöüƏĞİŞÇÖÜ]/u;

const COST = { script: 0.05, rule: 1, assumed: 1.5, double: 1, silent: 1, unknown: 10 };

/**
 * Lower-case a name the way Azerbaijani and Turkish do.
 * Capital I is ambiguous. It is read as ı only when the name has another special letter.
 */
export function normalise(name) {
  let text = String(name ?? "").normalize("NFC").trim().replace(/\s+/g, " ");
  text = text.replaceAll("İ", "i").replaceAll("I", SPECIAL.test(text) ? "ı" : "i");
  return text.toLowerCase().normalize("NFC");
}

/** Check one name. Returns {ok, reason} or {ok, parts}. */
export function readName(name) {
  const text = normalise(name);
  if (!text) return { ok: false, reason: "Type a name in both boxes." };
  if (text.length > LIMITS.characters) return { ok: false, reason: `A name can have at most ${LIMITS.characters} characters.` };
  if (!ALLOWED.test(text)) return { ok: false, reason: "NameBridge reads Latin letters (with Azerbaijani and Turkish letters) and Cyrillic letters only. Remove numbers and other symbols." };
  const parts = text.replace(/[.'’ʼ`]/gu, "").split(/[ -]+/u).filter(Boolean);
  if (!parts.length) return { ok: false, reason: "Type a name in both boxes." };
  if (parts.length > LIMITS.parts) return { ok: false, reason: `A name can have at most ${LIMITS.parts} parts.` };
  return { ok: true, text, parts };
}

const spellings = (sound) => [...sound.letters, ...sound.official, ...sound.common];

/** All rules that connect two different pieces of text, such as "ə" and "e". */
function buildPairs() {
  const pairs = new Map();
  for (const sound of SOUNDS) {
    for (const a of spellings(sound)) {
      for (const b of spellings(sound)) {
        if (a === b) continue;
        const direct = sound.letters.includes(a) || sound.letters.includes(b);
        const other = sound.letters.includes(a) ? b : a;
        const official = direct && (sound.official.includes(other) || (sound.letters.includes(a) && sound.letters.includes(b)));
        const pair = { from: a, to: b, letter: sound.id, note: sound.note, assumed: !direct, source: official ? "official" : "common" };
        const key = `${a}|${b}`;
        const known = pairs.get(key);
        // Prefer a rule where the original letter is visible, then an official one.
        const score = (p) => (p.assumed ? 2 : 0) + (p.source === "official" ? 0 : 1);
        if (!known || score(pair) < score(known)) pairs.set(key, pair);
      }
    }
  }
  return pairs;
}
const PAIRS = buildPairs();
const LONGEST = Math.max(...SOUNDS.flatMap(spellings).map((s) => s.length));

const latin = (ch) => SAME_LETTER[ch] ?? ch;

/** Find the cheapest way to line up two name parts, letter group by letter group. */
export function alignPart(a, b) {
  const best = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(null));
  best[0][0] = { cost: 0 };
  const offer = (i, j, prev, cost, step) => {
    const total = best[prev[0]][prev[1]].cost + cost;
    if (!best[i][j] || total < best[i][j].cost - 1e-9) best[i][j] = { cost: total, prev, step };
  };
  for (let i = 0; i <= a.length; i++) {
    for (let j = 0; j <= b.length; j++) {
      if (!best[i][j]) continue;
      const x = a[i], y = b[j];
      if (x && y) {
        if (x === y) offer(i + 1, j + 1, [i, j], 0, { kind: "same", a: x, b: y });
        else if (latin(x) === latin(y)) offer(i + 1, j + 1, [i, j], COST.script, { kind: "script", a: x, b: y });
        else offer(i + 1, j + 1, [i, j], COST.unknown, { kind: "unknown", a: x, b: y });
      }
      for (let m = 1; m <= LONGEST && i + m <= a.length; m++) {
        for (let n = 1; n <= LONGEST && j + n <= b.length; n++) {
          const pair = PAIRS.get(`${a.slice(i, i + m)}|${b.slice(j, j + n)}`);
          if (pair) offer(i + m, j + n, [i, j], pair.assumed ? COST.assumed : COST.rule, { kind: "rule", a: pair.from, b: pair.to, ...pair });
        }
      }
      if (x) {
        if (SILENT[x]) offer(i + 1, j, [i, j], COST.silent, { kind: "rule", a: x, b: "", letter: x, note: SILENT[x], source: "common", assumed: false });
        if (i > 0 && a[i - 1] === x) offer(i + 1, j, [i, j], COST.double, doubled(x, ""));
        offer(i + 1, j, [i, j], COST.unknown, { kind: "unknown", a: x, b: "" });
      }
      if (y) {
        if (SILENT[y]) offer(i, j + 1, [i, j], COST.silent, { kind: "rule", a: "", b: y, letter: y, note: SILENT[y], source: "common", assumed: false });
        if (j > 0 && b[j - 1] === y) offer(i, j + 1, [i, j], COST.double, doubled("", y));
        offer(i, j + 1, [i, j], COST.unknown, { kind: "unknown", a: "", b: y });
      }
    }
  }
  const steps = [];
  let at = [a.length, b.length];
  while (at[0] || at[1]) {
    const cell = best[at[0]][at[1]];
    steps.unshift(cell.step);
    at = cell.prev;
  }
  const unknown = steps.filter((s) => s.kind === "unknown").length;
  return { a, b, steps, cost: best[a.length][b.length].cost, unknown };
}

const doubled = (a, b) => ({ kind: "rule", a, b, letter: a || b, note: "A double letter is often written once.", source: "common", assumed: false });

/** Match the parts of two names in any order, with the lowest total cost. */
function matchParts(partsA, partsB) {
  const swap = partsA.length > partsB.length;
  const [short, long] = swap ? [partsB, partsA] : [partsA, partsB];
  const table = short.map((s) => long.map((l) => (swap ? alignPart(l, s) : alignPart(s, l))));
  let best = null;
  const visit = (row, used, chosen, cost) => {
    if (best && cost >= best.cost) return;
    if (row === short.length) { best = { cost, chosen: [...chosen] }; return; }
    for (let col = 0; col < long.length; col++) {
      if (used.has(col)) continue;
      used.add(col); chosen.push(col);
      // A tiny charge for moved parts keeps the written order when two choices are equal.
      visit(row + 1, used, chosen, cost + table[row][col].cost + (row === col ? 0 : 0.01));
      used.delete(col); chosen.pop();
    }
  };
  visit(0, new Set(), [], 0);
  const matches = best.chosen.map((col, row) => table[row][col]);
  const extra = long.filter((_, col) => !best.chosen.includes(col));
  const moved = best.chosen.some((col, i) => i > 0 && col < best.chosen[i - 1]);
  return { matches, extra, extraIn: extra.length ? (swap ? "first" : "second") : null, moved };
}

/** True when two parts share a stem and differ only in a surname ending. */
function endingChanged(a, b) {
  const cut = (part) => SURNAME_ENDINGS.filter((e) => part.endsWith(e) && part.length - e.length >= 3).map((e) => part.slice(0, -e.length));
  return cut(a).some((x) => cut(b).some((y) => alignPart(x, y).unknown === 0));
}

const VERDICTS = {
  same: "The spelling is the same",
  explained: "This could be the same name",
  check: "Some of this needs a check",
  different: "Spelling rules do not explain this",
};

/**
 * Compare two spellings of a name.
 *
 * Returns {ok:false, reason} for input it cannot read, otherwise the verdict, the
 * matched parts with their letter steps, the rules used and plain-language warnings.
 */
export function compareNames(first, second) {
  const a = readName(first), b = readName(second);
  if (!a.ok) return a;
  if (!b.ok) return b;
  const { matches, extra, extraIn, moved } = matchParts(a.parts, b.parts);
  const rules = [];
  const warnings = [];
  let unknown = 0, endings = 0, scriptChanged = false;
  for (const match of matches) {
    if (match.unknown && endingChanged(match.a, match.b)) { match.endingChanged = true; endings++; }
    unknown += match.unknown;
    for (const step of match.steps) {
      if (step.kind === "script") scriptChanged = true;
      if (step.kind !== "rule") continue;
      const seen = rules.find((r) => r.first === step.a && r.second === step.b);
      if (seen) seen.times++;
      else rules.push({ first: step.a, second: step.b, letter: step.letter, note: step.note, source: step.source, originalVisible: !step.assumed, times: 1 });
    }
  }
  const letters = matches.reduce((sum, m) => sum + Math.max(m.a.length, m.b.length), 0);
  const patronymicOnly = extra.length > 0 && extra.some((p) => PATRONYMIC_WORDS.includes(p));

  let verdict = "explained";
  if (unknown === 0 && !rules.length && !extra.length) verdict = "same";
  if (extra.length) verdict = "check";
  if (unknown) verdict = endings === matches.filter((m) => m.unknown).length || (unknown === 1 && letters >= 6) ? "check" : "different";

  if (endings) warnings.push("A surname ending is different. That is a change of surname, not a spelling rule. You may need a name change document.");
  else if (unknown && verdict === "check") warnings.push("One letter has no spelling rule behind it. It may be a typing mistake, or it may be a different name.");
  if (extra.length) warnings.push(`The ${extraIn} name has ${extra.length === 1 ? "an extra part" : "extra parts"}: ${extra.map(display).join(" ")}.${patronymicOnly ? " It looks like a father's name, which many foreign forms leave out." : ""}`);
  if (moved) warnings.push("The parts are in a different order. Many documents put the surname first.");
  if (scriptChanged) warnings.push("The two names use different alphabets.");
  const assumed = rules.filter((r) => !r.originalVisible).length;
  if (assumed && verdict !== "different") warnings.push("Neither spelling shows the original letter for some changes. A document in the original language makes the link stronger.");
  if (letters <= 6 && verdict !== "different") warnings.push("This name is short, so different names can look alike.");

  return {
    ok: true,
    verdict,
    headline: VERDICTS[verdict],
    first: String(first).trim(),
    second: String(second).trim(),
    parts: matches.map((m) => ({ first: m.a, second: m.b, endingChanged: Boolean(m.endingChanged), steps: m.steps.map((s) => ({ kind: s.kind, first: s.a, second: s.b })) })),
    extraParts: extra,
    rules,
    unexplainedLetters: unknown,
    warnings,
    limit: "This compares spelling only. It does not prove that two documents belong to one person.",
  };
}

const cap = (part) => {
  const first = [...part][0] ?? "";
  return (first === "i" ? "İ" : first === "ı" ? "I" : first.toUpperCase()) + part.slice(first.length);
};
export const display = cap;
/** Capitalise a spelling that is plain English letters, where i becomes I. */
const capPlain = (part) => part.charAt(0).toUpperCase() + part.slice(1);

/** The ways a name is usually rewritten. Each map changes one letter at a time. */
export const ROUTES = [
  { id: "marks", title: "Marks removed", why: "Systems that only accept A to Z drop the marks. Ə looks like E, so it often becomes E.",
    map: { ə: "e", ğ: "g", ı: "i", ş: "s", ç: "c", ö: "o", ü: "u" } },
  { id: "sound", title: "Written for English readers", why: "People choose English letters that sound close.",
    map: { ə: "a", x: "kh", q: "g", ğ: "gh", c: "j", j: "zh", ı: "i", ş: "sh", ç: "ch", ö: "o", ü: "u" } },
  { id: "long", title: "Passport style with double letters", why: "ICAO allows OE and UE for Ö and Ü. It has no rule for Ə, and some offices use AE.",
    map: { ə: "ae", ğ: "g", ı: "i", ş: "s", ç: "c", ö: "oe", ü: "ue" } },
  { id: "russian", title: "Through Russian documents", why: "The name was first written in Russian, then changed to Latin with the ICAO Cyrillic table.",
    map: { ə: "a", x: "kh", h: "g", q: "g", ğ: "g", c: "dzh", j: "zh", ı: "y", y: "i", ş: "sh", ç: "ch", ö: "e", ü: "iu" } },
];

/** Rewrite one part. Russian writes the ending -iyev as -иев, so one I is enough. */
function rewrite(part, route) {
  const text = [...part].map((ch) => route.map[ch] ?? ch).join("");
  return route.id === "russian" ? text.replaceAll("iie", "ie") : text;
}

/** List usual spellings for a name written in Azerbaijani or Turkish letters. */
export function listSpellings(name) {
  const read = readName(name);
  if (!read.ok) return { ...read, reason: read.reason.replace("in both boxes", "first") };
  if (/[а-яёҝғҹәһүөј]/u.test(read.text)) return { ok: false, reason: "Type the name in Azerbaijani or Turkish Latin letters to list its other spellings." };
  const list = ROUTES.map((route) => ({
    route: route.id, title: route.title, why: route.why,
    spelling: read.text.split(/([ -])/u).map((p) => capPlain(rewrite(p, route))).join(""),
  }));
  return { ok: true, name: String(name).trim(), spellings: list, note: "These are usual spellings, not official ones. The passport shows the official Latin spelling." };
}
