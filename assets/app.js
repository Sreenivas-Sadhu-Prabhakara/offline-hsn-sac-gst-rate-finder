/* HSN/SAC + GST-rate finder — page wiring. Logic lives in finder.js; this file only reads inputs and paints. */
(function () {
  "use strict";
  var F = window.GSTFIND, D = F.DATA;
  var KEY = "hsnfinder-v1";

  function load() {
    var s;
    try { s = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { s = {}; }
    if (typeof s.params !== "object" || !s.params) s.params = {};
    if (typeof s.overrides !== "object" || !s.overrides) s.overrides = {};
    // Drop anything malformed rather than trust what is in storage.
    Object.keys(s.overrides).forEach(function (id) { var v = s.overrides[id]; if (!F.byId(id) || typeof v !== "number" || v < 0 || v > 10000) delete s.overrides[id]; });
    Object.keys(s.params).forEach(function (k) { if (!D.PARAMS[k] || !/^\d{1,15}$/.test(String(s.params[k]))) delete s.params[k]; });
    s.b2b = s.b2b !== false;
    s.inter = s.inter === true;
    if (["all", "g", "s"].indexOf(s.kind) < 0) s.kind = "all";
    if (typeof s.aato !== "string") s.aato = "";
    return s;
  }
  var st = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* private mode: settings last for this visit */ } }

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function flag(cls, text) { return el("span", "flag " + cls, text); }
  function plain(paise) { var r = paise / 100n, f = paise % 100n; return String(r) + (f ? "." + String(f).padStart(2, "0") : ""); }
  function params() { var o = {}; Object.keys(D.PARAMS).forEach(function (k) { o[k] = BigInt(st.params[k] != null ? st.params[k] : D.PARAMS[k].def); }); return o; }
  function setPressed(sel, attr, val) { document.querySelectorAll(sel).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute(attr) === String(val))); }); }

  function rateLabel(e) {
    if (e.ng) return "No GST";
    if (st.overrides[e.id] != null) return F.formatRate(st.overrides[e.id]);
    if (e.slab) return F.formatRate(e.slab.lo) + " / " + F.formatRate(e.slab.hi);
    return F.formatRate(e.r);
  }

  function flagsFor(e, box) {
    if (st.overrides[e.id] != null) box.appendChild(flag("mine", "your rate"));
    if (e.ng) box.appendChild(flag("ng", "outside GST"));
    if (e.itc === false) box.appendChild(flag("", "without ITC"));
    if (e.slab) box.appendChild(flag("", "depends on value"));
    if (e.cess) box.appendChild(flag("verify", "cess may apply"));
    if (e.v) box.appendChild(flag("verify", "confirm"));
  }

  // ---- search
  var selected = null, shown = [];

  function renderResults(res) {
    var ol = $("results");
    ol.textContent = "";
    shown = res.results.map(function (r) { return r.entry; });
    shown.forEach(function (e) {
      var li = el("li", "result");
      li.setAttribute("aria-current", String(selected === e));
      var left = el("div");
      var top = el("div");
      top.appendChild(el("span", "code", (e.t === "s" ? "SAC " : "HSN ") + (e.c6 || e.c)));
      top.appendChild(document.createTextNode(" "));
      top.appendChild(el("span", "rn", e.n));
      left.appendChild(top);
      var meta = el("div", "rm");
      meta.appendChild(el("span", "rate", rateLabel(e)));
      flagsFor(e, meta);
      left.appendChild(meta);
      var btn = el("button", "btn ghost small", "Use");
      btn.type = "button";
      btn.setAttribute("aria-label", "Use " + e.n);
      btn.addEventListener("click", function () { select(e, true); });
      li.appendChild(left);
      li.appendChild(btn);
      ol.appendChild(li);
    });
  }

  function doSearch() {
    var q = $("q").value;
    var res = F.search(q, { kind: st.kind });
    renderResults(res);
    var s = $("find-status");
    if (res.mode === "empty") s.textContent = "Search by what the item is and how it is sold — loose or packed, fresh or dried.";
    else if (!res.results.length) s.textContent = res.mode === "code" ? "No listed item has a code starting " + q.trim() + ". This is a starter list — check the Customs Tariff or the SAC scheme." : "Nothing matched. Try another word for it, what it is made of, or the code.";
    else {
      s.textContent = res.results.length + (res.results.length === 1 ? " match" : " matches") + (res.mode === "code" ? " by code." : ".") +
        (res.unmatched.length ? " Not found: " + res.unmatched.join(", ") + "." : "");
    }
  }

  // ---- invoice line
  function row(body, label, value, cls) {
    var tr = el("tr", cls || "");
    tr.appendChild(el("td", "", label));
    tr.appendChild(el("td", "num", value));
    body.appendChild(tr);
  }

  function select(e, focus) {
    selected = e;
    $("line-empty").hidden = true;
    $("line").hidden = false;
    $("ov").value = st.overrides[e.id] != null ? String(st.overrides[e.id] / 100) : "";
    $("ov-error").textContent = "";
    $("copy-status").textContent = "";
    $("cess").value = "0"; // a cess belongs to the item it was typed for
    if (e.slab) {
      var lim = params()[e.slab.p];
      $("unit").value = plain(lim); // start at the limit so both sides of the switch are one edit away
    }
    renderLine();
    document.querySelectorAll("#results .result").forEach(function (li, i) { li.setAttribute("aria-current", String(shown[i] === e)); });
    if (focus) $("h-line").scrollIntoView({ block: "nearest" });
  }

  function aatoPaise() { var v = F.parseMoney(st.aato); return st.aato.trim() === "" ? null : v; }

  function renderLine() {
    var e = selected;
    if (!e) return;
    var errs = [];
    var unit = F.parseMoney($("unit").value), qty = F.parseQty($("qty").value), cess = F.parsePct($("cess").value);
    if (unit === null) errs.push("Value must be a number in rupees with up to 2 decimals.");
    if (qty === null || qty === 0n) errs.push("Quantity must be a positive number (up to 3 decimals).");
    if (cess === null) errs.push("Cess must be a percentage between 0 and 100.");
    var rate = F.rateFor(e, unit, params(), st.overrides);

    $("l-name").textContent = e.n;
    $("l-rate").textContent = rate.nonGst ? "Outside GST" : F.formatRate(rate.bp);
    var sub = [];
    if (rate.nonGst) sub.push("Do not charge GST on this supply");
    else if (rate.bp === 0) sub.push("Nil / exempt — no GST charged");
    else sub.push(st.inter ? "IGST " + F.formatRate(rate.bp) : "CGST " + F.formatRate(rate.bp / 2) + " + SGST/UTGST " + F.formatRate(rate.bp / 2));
    if (!rate.nonGst && !rate.itc) sub.push("without input tax credit");
    if (rate.overridden) sub.push("your override");
    $("l-sub").textContent = sub.join(" · ");

    // Code to print, by turnover slab.
    $("l-code-k").textContent = (e.t === "s" ? "SAC" : "HSN") + " to print";
    var dg = F.hsnDigits(aatoPaise(), st.b2b), cn = $("l-code-note");
    if (!dg) { $("l-code").textContent = e.c6 || e.c; cn.textContent = "Enter your turnover below to see how many digits you must print."; }
    else {
      var ic = F.invoiceCode(e, dg.digits);
      $("l-code").textContent = ic.code;
      cn.textContent = ic.short ? "6 digits required for your turnover — this list has only the 4-digit heading; take the subheading from the tariff."
        : dg.optional ? "Optional on this invoice to an unregistered buyer (turnover up to ₹5 crore)." : dg.digits + " digits required for your turnover.";
    }

    var notes = [];
    if (rate.slab) notes.push("Rate depends on value " + rate.slab.per + ": up to " + F.formatMoney(rate.slab.limit) + " → " + F.formatRate(rate.slab.lo) + ", above → " + F.formatRate(rate.slab.hi) + (rate.overridden ? " (overridden)." : "."));
    if (e.note) notes.push(e.note);
    if (e.v) notes.push("Confirm this rate against the current notification before relying on it.");
    if (!rate.nonGst && rate.bp === 0) notes.push("If you supply only nil-rated or exempt items, you issue a bill of supply instead of a tax invoice.");
    $("l-note").textContent = notes.join(" ");

    var ul = $("l-warns");
    ul.textContent = "";
    (e.w || []).forEach(function (w) { ul.appendChild(el("li", "", w)); });

    var see = $("l-see");
    see.textContent = "";
    if (e.see && e.see.length) {
      see.appendChild(el("span", "", "Often confused with:"));
      e.see.forEach(function (id) {
        var o = F.byId(id);
        var b = el("button", "btn ghost small", o.n + " (" + rateLabel(o) + ")");
        b.type = "button";
        b.addEventListener("click", function () { select(o, false); });
        see.appendChild(b);
      });
    }

    $("unit-l").textContent = e.slab ? "Taxable value " + D.PARAMS[e.slab.p].per : e.unit || "Taxable value per unit";
    $("unit-h").hidden = !!e.unit; // a value fixed by rule (pan masala's retail price) takes no discount
    $("line-error").textContent = errs.join(" ");
    var body = $("l-body");
    body.textContent = "";
    if (errs.length) return;
    var taxable = F.lineValue(unit, qty);
    if (rate.nonGst) { row(body, "Line value", F.formatMoney(taxable)); row(body, "GST", "not applicable", "total"); return; }
    var t = F.taxLine(taxable, rate.bp, st.inter, cess);
    row(body, "Taxable value", F.formatMoney(t.taxable));
    if (st.inter) row(body, "IGST @ " + F.formatRate(rate.bp), F.formatMoney(t.igst));
    else {
      row(body, "CGST @ " + F.formatRate(rate.bp / 2), F.formatMoney(t.cgst));
      row(body, "SGST/UTGST @ " + F.formatRate(rate.bp / 2), F.formatMoney(t.sgst));
    }
    if (cess) row(body, "Cess @ " + F.formatRate(cess), F.formatMoney(t.cess));
    row(body, "Total tax", F.formatMoney(t.tax), "total");
    row(body, "Line total", F.formatMoney(t.total));
  }

  // ---- overrides
  function renderOverrides() {
    var ids = Object.keys(st.overrides), ul = $("ov-list");
    ul.textContent = "";
    $("ov-empty").hidden = ids.length > 0;
    $("ov-clear-all").hidden = !ids.length;
    ids.forEach(function (id) {
      var e = F.byId(id), li = el("li");
      var left = el("span");
      left.appendChild(el("span", "code", e.c6 || e.c));
      left.appendChild(document.createTextNode(" " + e.n + " — "));
      left.appendChild(el("b", "", F.formatRate(st.overrides[id])));
      var b = el("button", "btn ghost small", "Remove");
      b.type = "button";
      b.setAttribute("aria-label", "Remove override for " + e.n);
      b.addEventListener("click", function () { delete st.overrides[id]; changed(); if (selected === e) $("ov").value = ""; });
      li.appendChild(left);
      li.appendChild(b);
      ul.appendChild(li);
    });
  }

  function changed() { save(); renderOverrides(); renderLine(); doSearch(); }

  // ---- turnover -> digits
  function renderDigits() {
    var out = $("digits-out"), v = aatoPaise();
    $("aato-error").textContent = (st.aato.trim() !== "" && v === null) ? "Turnover must be a number in rupees." : "";
    out.textContent = "";
    var dg = F.hsnDigits(v, st.b2b);
    if (!dg) { out.textContent = "Enter your turnover to see whether 4 or 6 digits are required."; return; }
    out.appendChild(el("b", "", dg.optional ? "Optional" : dg.digits + " digits"));
    out.appendChild(document.createTextNode(dg.digits === 6
      ? " — turnover above ₹5 crore: print the 6-digit HSN/SAC on every tax invoice."
      : dg.optional ? " — turnover up to ₹5 crore: HSN/SAC may be left off invoices to unregistered buyers (4 digits if you print it)."
        : " — turnover up to ₹5 crore: print at least the 4-digit HSN/SAC on invoices to registered buyers."));
  }

  // ---- thresholds
  function renderParams() {
    var box = $("params");
    box.textContent = "";
    Object.keys(D.PARAMS).forEach(function (k) {
      var P = D.PARAMS[k], f = el("div", "field");
      var lab = el("label", "", P.label);
      lab.htmlFor = "p-" + k;
      var wrap = el("div", "inp has-pre");
      wrap.appendChild(el("span", "pre", "₹"));
      var inp = el("input");
      inp.type = "text"; inp.id = "p-" + k; inp.inputMode = "decimal"; inp.autocomplete = "off";
      inp.value = plain(params()[k]);
      inp.addEventListener("change", function () {
        var v = F.parseMoney(inp.value);
        if (v === null) { $("params-error").textContent = "Thresholds must be amounts in rupees."; return; }
        $("params-error").textContent = "";
        st.params[k] = String(v);
        save(); renderLine();
      });
      wrap.appendChild(inp);
      f.appendChild(lab); f.appendChild(wrap);
      box.appendChild(f);
    });
  }

  // ---- offline support
  function offlinePill(text) { $("offline-pill").textContent = text; }
  function registerSW() {
    if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) { offlinePill("Offline install not available here"); return; }
    navigator.serviceWorker.register("sw.js").then(function () { return navigator.serviceWorker.ready; })
      .then(function () { offlinePill(navigator.onLine ? "Saved for offline use" : "Offline — using saved copy"); })
      .catch(function () { offlinePill("Offline install not available here"); });
    window.addEventListener("offline", function () { offlinePill("Offline — using saved copy"); });
    window.addEventListener("online", function () { offlinePill("Saved for offline use"); });
  }

  // ---- wiring
  $("find-form").addEventListener("submit", function (ev) { ev.preventDefault(); doSearch(); });
  $("q").addEventListener("input", doSearch);
  document.querySelectorAll("[data-kind]").forEach(function (b) {
    b.addEventListener("click", function () { st.kind = b.getAttribute("data-kind"); setPressed("[data-kind]", "data-kind", st.kind); save(); doSearch(); });
  });
  document.querySelectorAll("[data-inter]").forEach(function (b) {
    b.addEventListener("click", function () { st.inter = b.getAttribute("data-inter") === "1"; setPressed("[data-inter]", "data-inter", st.inter ? 1 : 0); save(); renderLine(); });
  });
  document.querySelectorAll("[data-b2b]").forEach(function (b) {
    b.addEventListener("click", function () { st.b2b = b.getAttribute("data-b2b") === "1"; setPressed("[data-b2b]", "data-b2b", st.b2b ? 1 : 0); save(); renderDigits(); renderLine(); });
  });
  ["unit", "qty", "cess"].forEach(function (id) { $(id).addEventListener("input", renderLine); });
  $("aato").addEventListener("input", function () { st.aato = $("aato").value; save(); renderDigits(); renderLine(); });

  $("ov-save").addEventListener("click", function () {
    var bp = F.parsePct($("ov").value);
    if (bp === null || $("ov").value.trim() === "") { $("ov-error").textContent = "Enter a rate between 0 and 100, e.g. 5 or 18."; return; }
    $("ov-error").textContent = "";
    st.overrides[selected.id] = bp;
    changed();
  });
  $("ov-clear").addEventListener("click", function () { delete st.overrides[selected.id]; $("ov").value = ""; changed(); });
  $("ov-clear-all").addEventListener("click", function () { st.overrides = {}; $("ov").value = ""; changed(); });
  $("params-reset").addEventListener("click", function () { st.params = {}; $("params-error").textContent = ""; save(); renderParams(); renderLine(); });

  $("copy").addEventListener("click", function () {
    var text = F.summary(selected, F.rateFor(selected, F.parseMoney($("unit").value), params(), st.overrides), st.inter);
    var done = function () { $("copy-status").textContent = "Copied."; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { $("copy-status").textContent = text; });
    else $("copy-status").textContent = text;
  });

  setPressed("[data-kind]", "data-kind", st.kind);
  setPressed("[data-inter]", "data-inter", st.inter ? 1 : 0);
  setPressed("[data-b2b]", "data-b2b", st.b2b ? 1 : 0);
  $("aato").value = st.aato;
  renderParams();
  renderDigits();
  renderOverrides();
  registerSW();
})();
