# Offline HSN/SAC + GST-rate finder

A free, offline-first web app (PWA) that maps everyday goods and services to their **HSN or SAC
code**, **GST rate** and **CGST/SGST or IGST split**, and warns about the classification mistakes
people commonly make with each item. No login, no server, no network calls: it is a static page
that caches itself so it keeps working without a connection. Part of the **Open MSME** family of
free tools for micro and small businesses in India and the Philippines.

Live: <https://sreenivas-sadhu-prabhakara.github.io/offline-hsn-sac-gst-rate-finder/>

## What it does

- **Keyword search** over a starter list of about 150 goods and services, with Hindi and trade
  names as keywords (ghee, kaju, haldi, chappal, atta, dhaba, darzi…). Typing digits searches by
  code instead: `0405`, `SAC 9963`, or an 8-digit tariff line such as `04059020`, which finds the
  6-digit subheading it sits under.
- **Rate and split** for the chosen item: the GST rate, CGST + SGST/UTGST (same state) or IGST
  (other state), any cess you enter, and the tax on one invoice line in whole paise.
- **Value-dependent rates**: garments and footwear (per piece / pair), hotel rooms (per unit per
  day) and cinema tickets switch rate at a value threshold. The thresholds are editable.
- **Misclassification warnings** on each entry — loose versus pre-packaged and labelled (5% only up to 25 kg or 25 litre), fresh
  versus dried, two products under one code at different rates, "without ITC" rates, supplies
  outside GST, composite supplies — plus "often confused with" links to the neighbouring entry.
- **Digits to print**: enter last year's aggregate turnover and whether the buyer is registered,
  and it tells you whether 4 or 6 digits are required, or that the code is optional. When 6 digits
  are needed and the list has only the 4-digit heading, it says so rather than guessing.
- **Rate overrides**: when a notification changes a rate, override that entry; overrides,
  thresholds and turnover are kept in your browser's local storage only.
- **Copy line text** for pasting onto an invoice, e.g. `Ghee — HSN 040590 — GST 5% (CGST 2.5% + SGST/UTGST 2.5%)`.

## Who it's for

Anyone raising GST invoices — shopkeepers, freelancers, small manufacturers, restaurants and
service providers — who needs a quick, trustworthy lookup without signing in to a portal.

## The named rules it implements

Rates checked on 22 December 2026. The rates and their dates live in `assets/data.js`.

| Rule | What the tool does with it | Source |
|------|----------------------------|--------|
| Section 31 CGST Act, 2017 and Rule 46 CGST Rules, 2017 | A tax invoice carries the HSN code / accounting code, rate and tax amounts. | |
| Notification No. 78/2020-Central Tax | Digits by aggregate turnover of the previous year: up to ₹5 crore, 4 digits (may be omitted on invoices to unregistered buyers); above ₹5 crore, 6 digits. | |
| Notification No. 9/2025-Central Tax (Rate), as amended | The goods rate schedule since 22 September 2025, in place of No. 1/2017. Pan masala: 40% from 1 February 2026, 28% plus cess up to 31 January 2026 (No. 19/2025). No listed rate moved with No. 01/2026 (1 May 2026, tariff lines inside 2202) or No. 02/2026 (1 November 2026). | [No. 01/2026](https://taxo.online/wp-content/uploads/2026/05/CTR-E-updated.pdf), [No. 02/2026](https://www.caalley.com/gst26/cgst-rate-notification-02.pdf) |
| Notification No. 10/2025-Central Tax (Rate), as amended | Exempt goods since 22 September 2025. Rice, atta, besan, dal, curd, honey and similar are taxed at 5% only in pre-packaged and labelled packs of 25 kg or 25 litre or less; loose goods and larger bags are nil. A sack holding several such packs is 5%. Frozen vegetables are nil. | [Text of No. 10/2025 with its definition, clause (a)(ii)](https://taxguru.in/goods-and-service-tax/gst-exemption-list-updated-key-goods-tax-free-wef-22nd-sep-2.html); [FAQ of July 2022, question 4, on sacks of retail packs](https://gstcouncil.gov.in/sites/default/files/2024-02/faqs_gst_prepackaged.pdf) |
| Notification No. 11/2017-Central Tax (Rate), as amended | The services rate schedule. Delivery through an e-commerce operator by a person not liable to register, or of goods sold through one, is 5% without input credit from 1 November 2026. Courier stays at 18%. | [No. 06/2026, serial 12(iii)](https://www.caalley.com/gst26/cgst-rate-notification-06.pdf) |
| Section 9(5) CGST Act, Notification No. 17/2017 as amended by No. 09/2026 | For that delivery, the e-commerce operator pays the tax when the supplier is not liable to register. | [No. 09/2026](https://www.caalley.com/gst26/cgst-rate-notification-09.pdf) |
| Rule 31D CGST Rules, 2017, inserted by No. 20/2025-Central Tax | From 1 February 2026 the taxable value of pan masala is the printed retail price less the tax in it: price × 100 ÷ 140. The entry says so and names it beside the value box; you work it out. GST compensation cess ended the day before. | [Text of No. 20/2025](https://taxguru.in/goods-and-service-tax/cbic-notifies-rules-rsp-based-valuation-pan-masala-tobacco.html), [end of the cess](https://www.businesstoday.in/personal-finance/tax/story/tobacco-tax-regime-from-february-1-excise-duty-health-cess-replace-gst-compensation-levy-513811-2026-01-31) |
| Section 9(1) and 9(2) CGST Act | Alcoholic liquor for human consumption, and petrol, diesel, ATF, natural gas and crude until notified, are shown as outside GST. | |
| Section 8 CGST Act | Composite-supply warning on repair and similar mixed jobs. | |
| Notification No. 13/2017-Central Tax (Rate) | Reverse-charge note on legal services supplied to a business entity. | |

## Install and run

No build step and no dependencies. Serve the folder over HTTP (needed for the offline service
worker) and open it:

```sh
python3 -m http.server 8137
```

Then visit <http://localhost:8137/>. In Chrome or Edge you can install it as an app from the
address bar; after the first visit it works offline. Opening `index.html` directly also works,
without offline caching.

Tests (Node 18+), covering search ranking, code matching, exact money parsing, tax splitting and
rounding, value slabs, overrides, the turnover-digits rule and the dataset's integrity:

```sh
node --test
```

The logic is in `assets/finder.js` (pure functions, no DOM), the data in `assets/data.js`, page
wiring in `assets/app.js`, offline caching in `sw.js`.

## Scope and accuracy

- **A starter list, not the tariff.** About 150 common items. If yours is not listed, look it up in
  the Customs Tariff (First Schedule) for goods or the SAC scheme for services.
- **Rates as of 1 November 2026, check current rules.** The list started from the 22 September 2025
  schedules. The text of Nos. 01, 02, 06 and 09 of 2026 was read on 22 December 2026. On the same day every goods
  entry was compared with the
  [consolidated goods chart of the West Bengal tax department](https://comtax.wb.gov.in/GST/GST_PPU/CONSOLIDATED%20GST%20RATE%20CHART%20OF%20GOODS_20260416.pdf),
  amended to 31 March 2026, which also gives the pan masala dates of No. 19/2025. The services
  entries were not compared one by one.
  Rates change by notification. Entries
  marked *confirm* are ones where we are less sure of the exact current entry or condition — verify
  them before relying on them. Every rate can be overridden in the tool.
- **Value thresholds are parameters.** The ₹2,500 per piece/pair (garments, footwear), ₹7,500 per
  unit per day (hotels) and ₹100 per ticket (cinema) limits are our reading of the September 2025
  changes and are editable — check current rules.
- **One rate per item, today's.** The tool has no invoice date. Where a rate changed since
  September 2025 (pan masala, delivery) the entry says from when, and what to do for an older supply.
- **No cess built in.** GST compensation cess on pan masala ended on 31 January 2026. For an older
  invoice, enter the cess yourself.
- **6-digit codes only where we list them.** Many entries carry only the 4-digit heading; the tool
  tells you when your turnover needs 6 digits and the subheading must come from the tariff. It does
  not list 8-digit tariff lines.
- **Not a ruling.** Classification can turn on facts the tool cannot see (composition, packing,
  end use). It does not handle composition-scheme rates, reverse-charge computation, place-of-supply
  rules beyond the same-state / other-state choice, e-invoicing, or custom item lists.
- Money is computed in integer paise with half-up rounding per tax head.

MIT licensed.
