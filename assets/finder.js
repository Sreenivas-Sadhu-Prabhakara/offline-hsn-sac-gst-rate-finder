/* HSN/SAC + GST-rate finder — pure logic (search, rates, tax maths). No DOM, no network.
   Money is BigInt paise; rates are basis points (1% = 100); quantities are BigInt thousandths. */
(function (root) {
  "use strict";
  var D = (typeof module !== "undefined" && module.exports) ? require("./data.js") : root.GSTDATA;

  var STOP = { a: 1, an: 1, the: 1, of: 1, and: 1, or: 1, for: 1, with: 1, in: 1, to: 1, by: 1, my: 1, gst: 1, hsn: 1, sac: 1, rate: 1, code: 1, ka: 1, ki: 1, ke: 1 };

  // shortcut: naive English plural stripping, enough for product nouns; swap for a real stemmer if recall suffers.
  function stem(w) {
    if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + "y";
    if (w.length > 4 && /(ches|shes|sses|xes)$/.test(w)) return w.slice(0, -2);
    if (w.length > 3 && /s$/.test(w) && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
    return w;
  }

  function tokens(text) {
    return String(text || "").toLowerCase()
      .replace(/t-shirt/g, "tshirt").replace(/e-rickshaw/g, "erickshaw").replace(/[^a-z0-9]+/g, " ").trim().split(" ")
      .filter(function (w) { return w && !STOP[w]; }).map(stem);
  }

  // Weighted token index: keywords 3, name 2, notes 0.5.
  function buildIndex(entries) {
    return entries.map(function (e) {
      var w = {};
      function add(list, weight) { list.forEach(function (t) { if (!w[t] || w[t] < weight) w[t] = weight; }); }
      add(tokens((e.note || "") + " " + (e.w || []).join(" ")), 0.5);
      add(tokens(e.n), 2);
      add(tokens(e.k.join(" ")), 3);
      return { e: e, w: w, keys: Object.keys(w) };
    });
  }

  var INDEX = buildIndex(D.ENTRIES);
  var BY_ID = {};
  D.ENTRIES.forEach(function (e) { BY_ID[e.id] = e; });

  function byId(id) { return BY_ID[id] || null; }

  // A code query matches when one code is a prefix of the other: "04" -> 0405…, "04059020" -> 040590.
  // Returns the matched length so a deeper match (6-digit) ranks above a heading-only one.
  function codeMatch(e, dg) {
    var best = 0;
    [e.c6, e.c].forEach(function (c) { if (c && (c.indexOf(dg) === 0 || dg.indexOf(c) === 0)) best = Math.max(best, Math.min(c.length, dg.length)); });
    return best;
  }

  // Returns { results: [{entry, score, matched}], unmatched, mode }. kind: "all" | "g" | "s".
  function search(query, opts) {
    opts = opts || {};
    var limit = opts.limit || 20, kind = opts.kind || "all";
    var pool = INDEX.filter(function (ix) { return kind === "all" || ix.e.t === kind; });
    var q = String(query || "").trim();
    if (!q) return { results: [], unmatched: [], mode: "empty" };
    var dg = q.replace(/^(hsn|sac)\s*/i, "").replace(/[\s.\-]/g, "");
    if (/^\d{2,8}$/.test(dg)) {
      var hits = pool.map(function (ix, order) { return { e: ix.e, m: codeMatch(ix.e, dg), order: order }; })
        .filter(function (h) { return h.m; })
        .sort(function (x, y) { return (y.m - x.m) || (x.order - y.order); });
      return { results: hits.slice(0, limit).map(function (h) { return { entry: h.e, score: h.m, matched: [] }; }), unmatched: [], mode: "code" };
    }
    var qt = tokens(q).filter(function (t, i, a) { return a.indexOf(t) === i; });
    if (!qt.length) return { results: [], unmatched: [], mode: "empty" };
    var seen = {}, scored = [];
    pool.forEach(function (ix, order) {
      var score = 0, matched = [];
      qt.forEach(function (t) {
        var best = ix.w[t] || 0;
        if (!best && t.length >= 3) {
          ix.keys.forEach(function (k) { if (k.indexOf(t) === 0 && ix.w[k] * 0.6 > best) best = ix.w[k] * 0.6; });
        }
        if (best) { score += best; matched.push(t); seen[t] = 1; }
      });
      if (matched.length) scored.push({ entry: ix.e, score: Math.round(score * 10) / 10, matched: matched, order: order });
    });
    // Rank by query words matched, then weight, then data order (data lists the common case first).
    scored.sort(function (x, y) { return (y.matched.length - x.matched.length) || (y.score - x.score) || (x.order - y.order); });
    return {
      results: scored.slice(0, limit).map(function (s) { return { entry: s.entry, score: s.score, matched: s.matched }; }),
      unmatched: qt.filter(function (t) { return !seen[t]; }),
      mode: "words"
    };
  }

  // Exact decimal parser: "1,23,456.78" / "₹ 99" -> BigInt in 10^-places units. Null if not a non-negative number.
  function parseDecimal(str, places) {
    var s = String(str == null ? "" : str).replace(/[₹,\s]/g, "");
    var m = /^(\d+)(?:\.(\d*))?$/.exec(s);
    if (!m) return null;
    var frac = m[2] || "";
    if (frac.length > places) return null;
    while (frac.length < places) frac += "0";
    return BigInt(m[1] + frac);
  }

  function parseMoney(str) { return parseDecimal(str, 2); }       // paise
  function parseQty(str) { return parseDecimal(str, 3); }         // thousandths of a unit
  function parsePct(str) { var v = parseDecimal(str, 2); return v === null || v > 10000n ? null : Number(v); } // bp, 0–100%

  // Half-up rounding of a*b/d for non-negative BigInts.
  function mulDivRound(a, b, d) { return (a * b * 2n + d) / (2n * d); }

  function groupIndian(digits) {
    if (digits.length <= 3) return digits;
    var last3 = digits.slice(-3), rest = digits.slice(0, -3);
    return rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + last3;
  }

  function formatMoney(paise) {
    var p = BigInt(paise), neg = p < 0n;
    if (neg) p = -p;
    var r = String(p / 100n), f = String(p % 100n).padStart(2, "0");
    return (neg ? "−" : "") + "₹" + groupIndian(r) + "." + f;
  }

  // Display only (a half rate can be 62.5 bp); never used in money arithmetic.
  function formatRate(bp) { return (bp / 100).toFixed(4).replace(/\.?0+$/, "") + "%"; }

  // Effective rate for an entry. unitPaise: value per piece/pair/day/ticket (BigInt or null).
  // params: { key: paise BigInt }. overrides: { id: bp }.
  function rateFor(entry, unitPaise, params, overrides) {
    var out = { bp: null, nonGst: !!entry.ng, overridden: false, slab: null, itc: entry.itc !== false };
    if (entry.ng) return out;
    if (overrides && Object.prototype.hasOwnProperty.call(overrides, entry.id)) {
      out.bp = overrides[entry.id]; out.overridden = true; return out;
    }
    if (entry.slab) {
      var P = D.PARAMS[entry.slab.p];
      var limit = (params && params[entry.slab.p] != null) ? BigInt(params[entry.slab.p]) : BigInt(P.def);
      out.slab = { key: entry.slab.p, limit: limit, per: P.per, lo: entry.slab.lo, hi: entry.slab.hi, known: unitPaise != null };
      // Until a unit value is known, show the lower slab and say it depends on value.
      out.bp = (unitPaise == null || BigInt(unitPaise) <= limit) ? entry.slab.lo : entry.slab.hi;
      out.slab.above = unitPaise != null && BigInt(unitPaise) > limit;
      if (out.slab.above) out.itc = true; // the higher slab (e.g. hotel 18%) comes with ITC
      return out;
    }
    out.bp = entry.r;
    return out;
  }

  // Tax on one invoice line. Intra-state: CGST + SGST at half the rate each; inter-state: IGST.
  function taxLine(taxablePaise, bp, interState, cessBp) {
    var v = BigInt(taxablePaise), r = BigInt(bp || 0), c = BigInt(cessBp || 0);
    var out = { taxable: v, cgst: 0n, sgst: 0n, igst: 0n, cess: mulDivRound(v, c, 10000n) };
    if (interState) out.igst = mulDivRound(v, r, 10000n);
    else { out.cgst = mulDivRound(v, r, 20000n); out.sgst = out.cgst; }
    out.tax = out.cgst + out.sgst + out.igst + out.cess;
    out.total = v + out.tax;
    return out;
  }

  function lineValue(unitPaise, qtyMilli) { return mulDivRound(BigInt(unitPaise), BigInt(qtyMilli), 1000n); }

  // HSN/SAC digits on a tax invoice by aggregate annual turnover of the preceding year
  // (Notification No. 78/2020-Central Tax): up to ₹5 crore -> 4 digits (may be omitted on B2C
  // invoices); above ₹5 crore -> 6 digits.
  var FIVE_CRORE = 5000000000n; // paise
  function hsnDigits(aatoPaise, toRegistered) {
    if (aatoPaise == null) return null;
    if (BigInt(aatoPaise) > FIVE_CRORE) return { digits: 6, optional: false };
    return { digits: 4, optional: !toRegistered };
  }

  // Code to print at the required length; short:true when the data only has the 4-digit heading.
  function invoiceCode(entry, digits) {
    if (digits === 6) return entry.c6 ? { code: entry.c6, short: false } : { code: entry.c, short: true };
    return { code: entry.c, short: false };
  }

  function summary(entry, rate, interState) {
    var kind = entry.t === "s" ? "SAC" : "HSN";
    if (rate.nonGst) return entry.n + " — " + kind + " " + entry.c + " — outside GST";
    var split = interState ? "IGST " + formatRate(rate.bp) : "CGST " + formatRate(rate.bp / 2) + " + SGST/UTGST " + formatRate(rate.bp / 2);
    return entry.n + " — " + kind + " " + (entry.c6 || entry.c) + " — GST " + formatRate(rate.bp) + " (" + split + ")" + (rate.itc ? "" : " — without ITC");
  }

  var api = {
    DATA: D, stem: stem, tokens: tokens, search: search, byId: byId,
    parseMoney: parseMoney, parseQty: parseQty, parsePct: parsePct, mulDivRound: mulDivRound,
    formatMoney: formatMoney, formatRate: formatRate, rateFor: rateFor, taxLine: taxLine, lineValue: lineValue,
    hsnDigits: hsnDigits, invoiceCode: invoiceCode, summary: summary
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.GSTFIND = api;
})(this);
