"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const F = require("../assets/finder.js");
const D = F.DATA;

const top = (q, kind) => F.search(q, { kind }).results[0].entry.id;
const ALLOWED_BP = new Set([0, 300, 500, 1800, 4000]);

test("dataset is well-formed", () => {
  const ids = new Set();
  for (const e of D.ENTRIES) {
    assert.ok(!ids.has(e.id), "duplicate id " + e.id);
    ids.add(e.id);
    assert.ok(e.t === "g" || e.t === "s", e.id);
    assert.match(e.c, /^\d{4}$/, e.id);
    if (e.t === "s") assert.match(e.c, /^99/, "SAC must start 99: " + e.id);
    else assert.doesNotMatch(e.c, /^99/, "goods code in SAC range: " + e.id);
    if (e.c6) { assert.match(e.c6, /^\d{6}$/, e.id); assert.equal(e.c6.slice(0, 4), e.c, "c6 not under heading: " + e.id); }
    assert.ok(e.n && e.k.length, "name/keywords: " + e.id);
    const kinds = [e.ng ? 1 : 0, e.r != null ? 1 : 0, e.slab ? 1 : 0].reduce((a, b) => a + b);
    assert.equal(kinds, 1, "exactly one of ng / r / slab: " + e.id);
    if (e.r != null) assert.ok(ALLOWED_BP.has(e.r), "unexpected rate " + e.r + " on " + e.id);
    if (e.slab) {
      assert.ok(D.PARAMS[e.slab.p], "slab param: " + e.id);
      assert.ok(ALLOWED_BP.has(e.slab.lo) && ALLOWED_BP.has(e.slab.hi) && e.slab.lo < e.slab.hi, e.id);
    }
  }
  for (const e of D.ENTRIES) for (const s of e.see || []) assert.ok(ids.has(s), e.id + " sees unknown " + s);
});

test("tokens normalise plurals, punctuation and stop words", () => {
  assert.equal(F.stem("biscuits"), "biscuit");
  assert.equal(F.stem("batteries"), "battery");
  assert.equal(F.stem("glass"), "glass");
  assert.deepEqual(F.tokens("Cotton T-shirts, GST rate for"), ["cotton", "tshirt"]);
});

test("keyword search finds the right entry, including Hindi names", () => {
  assert.equal(top("ghee"), "ghee");
  assert.equal(top("kaju"), "cashew");
  assert.equal(top("haldi"), "turmeric");
  assert.equal(top("chappal"), "footwear");
  assert.equal(top("packaged atta"), "atta-pack");
  assert.equal(top("loose chawal"), "rice-loose");
  assert.equal(top("cold drink"), "aerated");
  assert.equal(top("paneer"), "paneer");
  assert.equal(top("dry cleaning"), "laundry");
  assert.equal(top("hotel room"), "hotel");
  assert.equal(top("beauty parlour"), "salon");
  assert.equal(top("shop rent"), "rent-commercial");
  assert.equal(top("diapers"), "diaper");
  assert.equal(top("petrol"), "fuel");
  assert.equal(top("cotton tshirt"), "tshirt");
});

test("prefix matching, unmatched words, kind filter", () => {
  assert.equal(top("toothp"), "toothpaste");
  const r = F.search("ghee zzzqx");
  assert.equal(r.results[0].entry.id, "ghee");
  assert.deepEqual(r.unmatched, ["zzzqx"]);
  assert.equal(F.search("").mode, "empty");
  assert.equal(F.search("the of").mode, "empty");
  assert.ok(F.search("rent", { kind: "g" }).results.every((x) => x.entry.t === "g"));
  assert.ok(F.search("food", { kind: "s" }).results.every((x) => x.entry.t === "s"));
});

test("code search: prefix either way, deeper match first", () => {
  const r = F.search("04059020");
  assert.equal(r.mode, "code");
  assert.deepEqual(r.results.map((x) => x.entry.id), ["ghee", "butter"]);
  assert.deepEqual(F.search("0405").results.map((x) => x.entry.id).sort(), ["butter", "ghee"]);
  assert.ok(F.search("SAC 9963").results.some((x) => x.entry.id === "restaurant"));
  assert.ok(F.search("hsn 6109").results.some((x) => x.entry.id === "tshirt"));
  assert.equal(F.search("1234").results.length, 0);
});

test("money and percentage parsing is exact", () => {
  assert.equal(F.parseMoney("1,23,456.78"), 12345678n);
  assert.equal(F.parseMoney("₹ 99"), 9900n);
  assert.equal(F.parseMoney("0.1"), 10n);
  assert.equal(F.parseMoney("1.234"), null);
  assert.equal(F.parseMoney("-5"), null);
  assert.equal(F.parseMoney("abc"), null);
  assert.equal(F.parseQty("1.5"), 1500n);
  assert.equal(F.parsePct("12.5"), 1250);
  assert.equal(F.parsePct("101"), null);
});

test("formatting: Indian digit grouping and rates", () => {
  assert.equal(F.formatMoney(12345678n), "₹1,23,456.78");
  assert.equal(F.formatMoney(1234567890n), "₹1,23,45,678.90");
  assert.equal(F.formatMoney(5n), "₹0.05");
  assert.equal(F.formatMoney(-150n), "−₹1.50");
  assert.equal(F.formatRate(500), "5%");
  assert.equal(F.formatRate(250), "2.5%");
  assert.equal(F.formatRate(150), "1.5%");
  assert.equal(F.formatRate(4000), "40%");
});

test("tax line splits intra-state CGST/SGST and inter-state IGST, rounds half-up", () => {
  const a = F.taxLine(100000n, 1800, false, 0);
  assert.equal(a.cgst, 9000n); assert.equal(a.sgst, 9000n); assert.equal(a.igst, 0n);
  assert.equal(a.total, 118000n);
  const b = F.taxLine(100000n, 1800, true, 0);
  assert.equal(b.igst, 18000n); assert.equal(b.cgst, 0n);
  // ₹0.99 at 5%: 4.95 paise -> 5 IGST; 2.475 -> 2 each half
  assert.equal(F.taxLine(99n, 500, true, 0).igst, 5n);
  assert.equal(F.taxLine(99n, 500, false, 0).cgst, 2n);
  // ₹1.01 at 5% intra: 2.525 -> 3 paise each half
  assert.equal(F.taxLine(101n, 500, false, 0).cgst, 3n);
  const c = F.taxLine(100000n, 4000, false, 1200);
  assert.equal(c.cess, 12000n); assert.equal(c.tax, 52000n);
  assert.equal(F.lineValue(12345n, 1500n), 18518n); // 123.45 × 1.5 = 185.175 -> 185.18
});

test("value-dependent rates use the editable threshold", () => {
  const ts = F.byId("tshirt");
  assert.equal(F.rateFor(ts, 99900n, {}, {}).bp, 500);
  assert.equal(F.rateFor(ts, 250000n, {}, {}).bp, 500, "at the limit stays in the lower slab");
  assert.equal(F.rateFor(ts, 250001n, {}, {}).bp, 1800);
  assert.equal(F.rateFor(ts, 150000n, { apparel: 100000n }, {}).bp, 1800, "user threshold applies");
  const unknown = F.rateFor(ts, null, {}, {});
  assert.equal(unknown.bp, 500); assert.equal(unknown.slab.known, false);
  const h = F.byId("hotel");
  const lo = F.rateFor(h, 500000n, {}, {}), hi = F.rateFor(h, 900000n, {}, {});
  assert.equal(lo.bp, 500); assert.equal(lo.itc, false);
  assert.equal(hi.bp, 1800); assert.equal(hi.itc, true);
});

test("overrides win; non-GST entries have no rate", () => {
  assert.equal(F.rateFor(F.byId("ghee"), null, {}, { ghee: 1200 }).bp, 1200);
  assert.ok(F.rateFor(F.byId("ghee"), null, {}, { ghee: 1200 }).overridden);
  assert.equal(F.rateFor(F.byId("tshirt"), 900000n, {}, { tshirt: 500 }).bp, 500);
  const fuel = F.rateFor(F.byId("fuel"), null, {}, {});
  assert.equal(fuel.nonGst, true); assert.equal(fuel.bp, null);
  assert.equal(F.rateFor(F.byId("restaurant"), null, {}, {}).itc, false);
});

test("HSN digits by turnover (Notification 78/2020-CT)", () => {
  assert.deepEqual(F.hsnDigits(500000000000n / 100n, true), { digits: 4, optional: false }); // exactly ₹5 crore
  assert.deepEqual(F.hsnDigits(5000000000n, false), { digits: 4, optional: true });
  assert.deepEqual(F.hsnDigits(5000000001n, false), { digits: 6, optional: false });
  assert.equal(F.hsnDigits(null, true), null);
  assert.deepEqual(F.invoiceCode(F.byId("ghee"), 6), { code: "040590", short: false });
  assert.deepEqual(F.invoiceCode(F.byId("ghee"), 4), { code: "0405", short: false });
  assert.deepEqual(F.invoiceCode(F.byId("pasta"), 6), { code: "1902", short: true });
});

test("summary line for copying onto an invoice", () => {
  const g = F.byId("ghee");
  assert.equal(F.summary(g, F.rateFor(g, null, {}, {}), false), "Ghee — HSN 040590 — GST 5% (CGST 2.5% + SGST/UTGST 2.5%)");
  const r = F.byId("restaurant");
  assert.match(F.summary(r, F.rateFor(r, null, {}, {}), true), /SAC 996331 — GST 5% \(IGST 5%\) — without ITC$/);
  assert.match(F.summary(F.byId("liquor"), F.rateFor(F.byId("liquor"), null, {}, {}), false), /outside GST$/);
});

test("nil / 5% food entries carry the 25 kg or 25 litre limit", () => {
  const packed = D.ENTRIES.filter((e) => /-pack$/.test(e.id) || e.id === "honey"), loose = D.ENTRIES.filter((e) => /-loose$/.test(e.id) || e.id === "besan");
  assert.equal(packed.length, 7); assert.equal(loose.length, 7);
  for (const e of packed) { assert.equal(e.r, 500); assert.match(e.n, /up to 25 kg/); }
  for (const e of loose) { assert.equal(e.r, 0); assert.match(e.n, /above 25 kg/); }
  for (const e of packed.concat(loose)) assert.match(e.w.join(" "), /25 kg or 25 litre or less/);
  assert.deepEqual(F.search("rice bag").results.slice(0, 2).map((x) => x.entry.id), ["rice-loose", "rice-pack"]);
  assert.equal(top("packaged dal"), "pulses-pack");
  assert.equal(top("packaged rice"), "rice-pack");
});

test("delivery shows both the courier rate and the e-commerce rate of 1 November 2026", () => {
  const ids = F.search("delivery").results.map((x) => x.entry.id);
  assert.ok(ids.indexOf("courier") >= 0 && ids.indexOf("courier") < 2);
  assert.ok(ids.indexOf("delivery-app") >= 0 && ids.indexOf("delivery-app") < 2);
  assert.equal(F.byId("courier").r, 1800);
  const r = F.rateFor(F.byId("delivery-app"), null, {}, {});
  assert.equal(r.bp, 500); assert.equal(r.itc, false);
  assert.match(F.byId("delivery-app").note, /From 1 November 2026/);
});

test("pan masala: 40% with its start date and the rate before it", () => {
  const e = F.byId("panmasala");
  assert.equal(e.r, 4000);
  assert.match(e.note, /from 1 February 2026,/);
  assert.match(e.note, /Up to 31 January 2026 it was 28% plus cess/);
});

test("pan masala: taxed on the printed retail price (Rule 31D), and gutka is not its code", () => {
  const e = F.byId("panmasala");
  assert.match(e.unit, /retail price × 100 ÷ 140/i);
  // ₹10 pack: 10 × 40 / 140 = 2.857, on a value of 7.143
  const t = F.taxLine(714n, e.r, true, 0);
  assert.equal(t.igst, 286n); assert.equal(t.total, 1000n);
  assert.match(e.note, /₹10 pack has a value of ₹7\.14 and tax of ₹2\.86/);
  assert.ok(!e.cess, "GST compensation cess ended on 31 January 2026");
  assert.match(F.search("gutka").results[0].entry.w.join(" "), /2403/);
});

test("entries put right against the consolidated goods chart of the exempt and 5% lists", () => {
  assert.equal(F.byId("frozen-veg").r, 0);           // 0710, exempt list serial 36
  assert.equal(top("frozen peas"), "frozen-veg");
  assert.match(F.byId("veg").w.join(" "), /nil too/);
  assert.equal(top("yoghurt"), "curd-pack");         // yoghurt is 5% loose or packed
  assert.deepEqual(F.search("besan").results.slice(0, 2).map((x) => x.entry.r), [0, 500]);
  assert.deepEqual(F.search("honey").results.slice(0, 2).map((x) => x.entry.r).sort(), [0, 500]);
  assert.match(F.byId("coffee").w.join(" "), /not roasted are nil/);
  assert.match(F.byId("juice").w.join(" "), /5%: tariff line 2202 99 21 or 2202 99 29 from 1 May 2026/); // No. 01/2026 renumbered serial 150
});

test("poha and murmura: nil loose, 5% in a labelled pack, never only the cornflakes rate", () => {
  for (const q of ["poha", "murmura"]) {
    const top2 = F.search(q).results.slice(0, 2).map((x) => x.entry);
    assert.deepEqual(top2.map((e) => e.r).sort((a, b) => a - b), [0, 500], q);
    assert.ok(top2.every((e) => /^poha-/.test(e.id)), q);
  }
});

test("a value fixed by rule hides the 'after discount' hint", () => {
  const src = require("node:fs").readFileSync(require("node:path").join(__dirname, "../assets/app.js"), "utf8");
  assert.match(src, /\$\("unit-h"\)\.hidden = !!e\.unit;/);
  assert.ok(F.byId("panmasala").unit, "pan masala carries its own value label");
});

test("app delivery names both conditions of No. 06/2026, so a registered rider is not told 5% by default", () => {
  const e = F.byId("delivery-app");
  assert.match(e.n, /not liable to register/);
  assert.match(e.n, /goods sold through an app/);
  assert.match(e.w.join(" "), /liable to register, your delivery through an app is in this entry only when the goods were sold/);
});
