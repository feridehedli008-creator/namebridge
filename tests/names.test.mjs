import assert from "node:assert/strict";
import test from "node:test";
import { compareNames, listSpellings, normalise, SOUNDS } from "../js/names.js";

const verdict = (a, b) => compareNames(a, b).verdict;

test("explains real spelling changes", () => {
  for (const [a, b] of [
    ["Əhədli", "Ahadli"], ["Əhədli", "Ehedli"], ["Ahadli", "Ehedli"],
    ["Şəbnəm Cəfərova", "Shabnam Jafarova"], ["Şəbnəm Cəfərova", "Sebnem Ceferova"],
    ["Şəbnəm Cəfərova", "Шабнам Джафарова"], ["Həsənov", "Гасанов"], ["Həsənov", "Gasanov"],
    ["Xəyal Quliyev", "Khayal Guliyev"], ["Xəyal Quliyev", "Хаял Гулиев"], ["Çağrı Öztürk", "Cagri Oeztuerk"],
    ["Qasımov", "Kasimov"], ["Günel", "Гюнель"], ["Məmməd", "Mamed"], ["Yusif", "Юсиф"],
  ]) assert.equal(verdict(a, b), "explained", `${a} / ${b}: ${JSON.stringify(compareNames(a, b))}`);
});

test("does not explain different names", () => {
  for (const [a, b] of [
    ["Leyla Məmmədova", "Aysel Quliyeva"], ["Orxan", "Tural"], ["Rəşad Əliyev", "Rəşid Vəliyev"],
    ["Nigar", "Nərgiz"], ["Kamran Həsənov", "Kənan Hüseynov"], ["Elçin", "Elnur"], ["Murad", "Samir"],
  ]) assert.equal(verdict(a, b), "different", `${a} / ${b}`);
});

test("one wrong letter needs a check", () => {
  assert.equal(verdict("Kamran Aliyev", "Kamram Aliyev"), "check");
  assert.equal(verdict("Rəşad Əliyev", "Rəşad Vəliyev"), "check");
});

test("same spelling, whatever the case or the alphabet", () => {
  assert.equal(verdict("Kamran", "KAMRAN"), "same");
  assert.equal(verdict("ELNUR ƏLİYEV", "Elnur Əliyev"), "same");
  assert.equal(verdict("Камран", "Kamran"), "same");
  assert.equal(normalise("AYDIN ŞIX"), "aydın şıx");
});

test("a changed surname ending is not a spelling rule", () => {
  for (const b of ["Əhədov", "Əhədzadə", "Ahadov"]) {
    const result = compareNames("Fərid Əhədli", `Farid ${b}`);
    assert.equal(result.verdict, "check", b);
    assert.match(result.warnings.join(" "), /surname ending/);
  }
});

test("extra and moved parts are reported", () => {
  const extra = compareNames("Cəfərova Şəbnəm Rauf qızı", "Shabnam Jafarova");
  assert.equal(extra.verdict, "check");
  assert.deepEqual(extra.extraParts, ["rauf", "qızı"]);
  assert.match(extra.warnings.join(" "), /father's name/);
  assert.match(extra.warnings.join(" "), /different order/);
  const moved = compareNames("Cəfərova Şəbnəm", "Shabnam Jafarova");
  assert.equal(moved.verdict, "explained");
});

test("the result is the same in both directions", () => {
  for (const [a, b] of [["Xəyal Quliyev", "Khayal Guliyev"], ["Orxan", "Tural"], ["Kamran", "Kamram"]]) {
    const one = compareNames(a, b), two = compareNames(b, a);
    assert.equal(one.verdict, two.verdict);
    assert.equal(one.rules.length, two.rules.length);
  }
});

test("says when the original letter is not visible", () => {
  const rule = compareNames("Ahadli", "Ehedli").rules[0];
  assert.equal(rule.letter, "ə");
  assert.equal(rule.originalVisible, false);
  assert.equal(compareNames("Əhədli", "Ehedli").rules[0].originalVisible, true);
});

test("official labels match the ICAO table", () => {
  assert.equal(compareNames("Şahin", "Sahin").rules[0].source, "official");
  assert.equal(compareNames("Əli", "Ali").rules[0].source, "common");
  assert.deepEqual(SOUNDS.find((s) => s.id === "ə").official, []);
});

test("every listed spelling is explained by the comparer", () => {
  for (const name of ["Şəbnəm Cəfərova", "Xəyal Quliyev", "Çağrı Öztürk", "Günəş Ağayeva", "Hüseyn Rəcəbli", "Jalə Şıxlı", "Əhəd-Əli"]) {
    const list = listSpellings(name);
    assert.equal(list.spellings.length, 4);
    for (const { spelling, route } of list.spellings) {
      assert.match(spelling, /^[A-Za-z -]+$/, `${route}: ${spelling}`);
      assert.ok(["same", "explained"].includes(verdict(name, spelling)), `${name} / ${spelling}`);
    }
  }
  assert.equal(listSpellings("Xəyal Quliyev").spellings[3].spelling, "Khaial Guliev");
  assert.equal(listSpellings("Şəbnəm Cəfərova").spellings[1].spelling, "Shabnam Jafarova");
});

test("refuses input it cannot read, without throwing", () => {
  for (const bad of ["", "   ", "---", "Ali123", "<b>Ali</b>", "محمد", "a".repeat(81), "a b c d e f g", null, undefined, {}]) {
    const result = compareNames(bad, "Ali");
    assert.equal(result.ok, false, String(bad));
    assert.ok(result.reason);
  }
  assert.equal(listSpellings("Шабнам").ok, false);
});

// A list written for this test, not collected from real people.
const COMMON_NAMES = "Əli Vəli Leyla Aysel Aytən Aygün Aynur Günel Gülnar Nigar Nərgiz Nərmin Lalə Jalə Səbinə Şəbnəm Şəhla Sevda Sevinc Ülviyyə Ulduz Fatimə Zəhra Zeynəb Xədicə Mədinə Murad Tural Orxan Elçin Elnur Elşən Elxan Rəşad Rəşid Rauf Ramil Ramin Rövşən Kamran Kənan Kamal Kamil Cavid Cavad Cəmil Cəmilə Camal Fərid Fəridə Fuad Fərhad Həsən Hüseyn Hikmət Xəyal Xalid Qasım Qulu Quliyev Əliyev Vəliyev Həsənov Hüseynov Məmmədov Əhmədov Əhədov Cəfərov Cabbarov Rəcəbov İsmayılov İbrahimov Abbasov Babayev Nəsirov Nəzərov Səfərov Səmədov Rzayev Yusifov Yunusov Ağayev Qarayev Kərimov Kazımov Tağıyev Talıbov Şirinov Süleymanov Sultanov Zeynalov".split(" ");

test("no two different names in a list of 91 are called the same", () => {
  let pairs = 0;
  for (let i = 0; i < COMMON_NAMES.length; i++) {
    for (let j = i + 1; j < COMMON_NAMES.length; j++) {
      pairs++;
      assert.ok(["different", "check"].includes(verdict(COMMON_NAMES[i], COMMON_NAMES[j])), `${COMMON_NAMES[i]} / ${COMMON_NAMES[j]}`);
    }
  }
  assert.equal(pairs, 4095);
});
