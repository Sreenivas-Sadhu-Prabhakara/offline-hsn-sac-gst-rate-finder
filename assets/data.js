/* Starter GST rate data for the offline HSN/SAC + GST-rate finder.
   Compiled from the GST rate schedules as rationalised with effect from 22 September 2025
   (56th GST Council meeting): Notification 9/2025-CT(Rate) for goods, 10/2025 for exempt goods,
   11/2017 as amended for services. Later amendments, checked on 22 December 2026:
     19/2025, from 1 Feb 2026: pan masala and most tobacco 40%, before that 28% plus cess
     01/2026, from 1 May 2026: new tariff lines inside heading 2202, no listed rate moves
     02/2026, from 1 Nov 2026: tractor-tyre retreads and seaweed fertiliser, not listed here
     06/2026 and 09/2026, from 1 Nov 2026: delivery through or for an e-commerce operator 5%
   Every goods entry was compared on 22 December 2026 with the West Bengal tax department's
   consolidated goods chart (No. 9/2025 and 10/2025 as amended to 31 March 2026).
   Rates change by notification: every rate here can be overridden in
   the tool, and entries marked v:true are ones you should confirm against the current notification
   before you rely on them. Plain-language names and keywords are ours, not the legal text.

   Fields: id · t "g" goods / "s" services · c HSN heading or SAC group (4 digits) · c6 six-digit
   subheading/SAC where we list one · n name · k search keywords (incl. Hindi/regional names) ·
   r rate in basis points (500 = 5%) · slab {p: PARAMS key, lo, hi} value-dependent rate ·
   unit label for the value box, where the taxable value is not the sale price ·
   ng outside GST · itc:false rate applies only without input tax credit · cess:true a separate
   levy/cess may apply · v confirm before relying · note condition · w misclassification warnings ·
   see ids of entries this is often confused with. */
(function (root) {
  "use strict";

  // Value thresholds that switch a rate. Amounts in paise. All editable in the tool.
  var PARAMS = {
    apparel: { label: "Readymade garments — 5% up to this sale value per piece", def: 250000, per: "per piece" },
    footwear: { label: "Footwear — 5% up to this sale value per pair", def: 250000, per: "per pair" },
    hotel: { label: "Hotel rooms — 5% (no ITC) up to this value per unit per day", def: 750000, per: "per unit per day" },
    cinema: { label: "Cinema tickets — 5% up to this ticket price", def: 10000, per: "per ticket" }
  };

  // Notification 10/2025-CT(Rate), from 22 September 2025: the 5% covers packs of not more than 25 kg or 25 litre.
  var PACK = "5% applies only to a pack of 25 kg or 25 litre or less that is pre-packaged and labelled for retail sale. Loose goods are nil, and so is a sealed, labelled bag above 25 kg or 25 litre (26, 30 or 50 kg). A big sack that holds several such retail packs is 5%.";

  var E = [
    // ---- dairy, eggs, honey
    { id: "milk", t: "g", c: "0401", n: "Milk — fresh, pasteurised or UHT", k: ["milk", "doodh", "dudh", "uht", "tetra", "toned", "pasteurised"], r: 0,
      w: ["Flavoured milk and milk-based drinks are not 0401 — they are beverages under 2202 and taxed differently.", "Condensed milk and milk powder are 0402, not 0401."], see: ["condensed", "plantmilk"] },
    { id: "condensed", t: "g", c: "0402", n: "Condensed milk, milk powder", k: ["condensed", "milkmaid", "milk powder", "dairy whitener", "skimmed"], r: 500, v: true, see: ["milk"] },
    { id: "curd-loose", t: "g", c: "0403", n: "Curd, lassi, buttermilk — loose, or above 25 kg or litre", k: ["curd", "dahi", "lassi", "buttermilk", "chaas", "chhach"], r: 0, v: true, w: [PACK, "Yoghurt, cream and flavoured or fruit curd are 5%, loose or packed."], see: ["curd-pack"] },
    { id: "curd-pack", t: "g", c: "0403", n: "Curd, lassi, buttermilk — pre-packaged and labelled, up to 25 kg or litre", k: ["curd", "dahi", "lassi", "buttermilk", "chaas", "packaged", "yoghurt"], r: 500, v: true, w: [PACK, "Yoghurt, cream and flavoured or fruit curd are 5%, loose or packed."], see: ["curd-loose"] },
    { id: "butter", t: "g", c: "0405", c6: "040510", n: "Butter", k: ["butter", "makhan", "makkhan"], r: 500 },
    { id: "ghee", t: "g", c: "0405", c6: "040590", n: "Ghee", k: ["ghee", "ghi", "clarified butter", "desi ghee"], r: 500,
      w: ["Vanaspati (hydrogenated vegetable oil) is not ghee — it is under Chapter 15."] },
    { id: "paneer", t: "g", c: "0406", c6: "040610", n: "Paneer, chena", k: ["paneer", "chena", "chhena", "cottage cheese"], r: 0,
      w: ["Cheese (processed cheese, cheese slices, mozzarella) shares heading 0406 but is 5%. The product decides the rate, not the heading."], see: ["cheese"] },
    { id: "cheese", t: "g", c: "0406", n: "Cheese (processed, slices, mozzarella)", k: ["cheese", "mozzarella", "cheddar", "slices"], r: 500, see: ["paneer"] },
    { id: "eggs", t: "g", c: "0407", n: "Eggs, in shell, fresh", k: ["egg", "anda", "ande", "eggs"], r: 0 },
    { id: "honey", t: "g", c: "0409", c6: "040900", n: "Natural honey — pre-packaged and labelled, up to 25 kg or litre", k: ["honey", "shahad", "madhu", "packaged"], r: 500,
      w: [PACK, "Artificial honey and honey-based preparations are not 0409."], see: ["honey-loose"] },
    { id: "honey-loose", t: "g", c: "0409", c6: "040900", n: "Natural honey — loose, or above 25 kg or litre", k: ["honey", "shahad", "madhu"], r: 0, w: [PACK], see: ["honey"] },

    // ---- vegetables, fruit, nuts
    { id: "potato", t: "g", c: "0701", n: "Potatoes — fresh or chilled", k: ["potato", "aloo", "alu"], r: 0, see: ["frozen-veg"] },
    { id: "tomato", t: "g", c: "0702", c6: "070200", n: "Tomatoes — fresh or chilled", k: ["tomato", "tamatar"], r: 0 },
    { id: "onion", t: "g", c: "0703", c6: "070310", n: "Onions, shallots — fresh or chilled", k: ["onion", "pyaz", "pyaaz", "kanda", "shallot"], r: 0,
      w: ["Dehydrated onion flakes or powder are 0712, a different code. They are nil too, unless prepared further."] },
    { id: "veg", t: "g", c: "0709", n: "Other fresh vegetables (greens, gourds, chillies)", k: ["vegetable", "sabzi", "sabji", "palak", "spinach", "bhindi", "okra", "gourd", "lauki", "green chilli", "mirchi", "brinjal", "baingan"], r: 0,
      w: ["Frozen vegetables are 0710, a different code. They are nil too."], see: ["frozen-veg"] },
    { id: "frozen-veg", t: "g", c: "0710", n: "Frozen vegetables (frozen peas, mixed veg)", k: ["frozen", "frozen peas", "matar", "mixed vegetable"], r: 0,
      w: ["Nil covers vegetables that are raw, steamed or boiled, then frozen. Frozen vegetables prepared any other way (French fries) are 2004, at 5%."], see: ["veg", "potato"] },
    { id: "pulses-loose", t: "g", c: "0713", n: "Dried pulses (dal) — loose, or bags above 25 kg", k: ["dal", "daal", "pulses", "lentil", "chana", "moong", "toor", "arhar", "urad", "masoor", "rajma"], r: 0, w: [PACK], see: ["pulses-pack"] },
    { id: "pulses-pack", t: "g", c: "0713", n: "Dried pulses (dal) — pre-packaged and labelled, up to 25 kg", k: ["dal", "daal", "pulses", "lentil", "packaged", "branded"], r: 500, w: [PACK], see: ["pulses-loose"] },
    { id: "coconut", t: "g", c: "0801", n: "Coconuts — fresh (incl. tender coconut)", k: ["coconut", "nariyal", "tender coconut", "elaneer"], r: 0,
      w: ["Copra (dried coconut kernel) is 1203 and taxed; coconut oil is Chapter 15."], see: ["copra", "coconut-oil"] },
    { id: "copra", t: "g", c: "1203", n: "Copra (dried coconut kernel)", k: ["copra", "dry coconut", "khopra", "kopra"], r: 500, see: ["coconut"] },
    { id: "cashew", t: "g", c: "0801", c6: "080132", n: "Cashew nuts — shelled (kaju)", k: ["cashew", "kaju", "kernel"], r: 500,
      w: ["Cashew in shell (raw cashew nut) is 080131, a different line — check which you sell."] },
    { id: "almond", t: "g", c: "0802", c6: "080212", n: "Almonds — shelled (badam)", k: ["almond", "badam", "dry fruit", "dryfruit", "pista", "pistachio", "walnut", "akhrot"], r: 500 },
    { id: "banana", t: "g", c: "0803", n: "Bananas — fresh", k: ["banana", "kela", "plantain"], r: 0 },
    { id: "dates", t: "g", c: "0804", c6: "080410", n: "Dates (khajoor)", k: ["dates", "khajur", "khajoor"], r: 500 },
    { id: "mango", t: "g", c: "0804", c6: "080450", n: "Mangoes — fresh", k: ["mango", "aam", "alphonso", "guava", "amrud"], r: 0,
      w: ["Dried or sliced-dried mango shares subheading 080450 but is not nil-rated. Same code, different rate — the form of the goods decides."], see: ["mango-dried"] },
    { id: "mango-dried", t: "g", c: "0804", c6: "080450", n: "Mangoes — sliced, dried", k: ["dried mango", "amchur", "aamchur", "mango slices", "dried"], r: 500, v: true, see: ["mango"] },
    { id: "apple", t: "g", c: "0808", n: "Apples, pears — fresh", k: ["apple", "seb", "pear", "nashpati", "fruit", "phal"], r: 0 },

    // ---- tea, coffee, spices, cereals, flour
    { id: "tea", t: "g", c: "0902", n: "Tea (leaf, dust, CTC)", k: ["tea", "chai", "patti", "chai patti", "ctc", "green tea"], r: 500,
      w: ["Unprocessed green tea leaves are nil.", "Instant tea or tea premixes can fall under 2101 — read the heading."] },
    { id: "coffee", t: "g", c: "0901", n: "Coffee — roasted beans or ground", k: ["coffee", "beans", "filter coffee", "ground coffee"], r: 500,
      w: ["Coffee beans that are not roasted are nil."], see: ["instant-coffee"] },
    { id: "instant-coffee", t: "g", c: "2101", n: "Instant coffee, coffee extracts", k: ["instant coffee", "coffee extract", "nescafe", "soluble"], r: 500, see: ["coffee"] },
    { id: "spices", t: "g", c: "0904", n: "Spices — pepper, dried chilli (whole or powder)", k: ["pepper", "kali mirch", "chilli powder", "lal mirch", "spice", "masala", "jeera", "cumin"], r: 500,
      w: ["Fresh (not dried) green chillies are vegetables and nil-rated."], see: ["veg"] },
    { id: "turmeric", t: "g", c: "0910", c6: "091030", n: "Turmeric — dried or powder (haldi)", k: ["turmeric", "haldi", "ginger", "adrak", "saunth"], r: 500,
      w: ["Fresh (raw, undried) turmeric and ginger are nil-rated; dried or powdered are 5%."] },
    { id: "rice-loose", t: "g", c: "1006", c6: "100630", n: "Rice — loose, or bags above 25 kg", k: ["rice", "chawal", "basmati", "sona masoori", "kolam", "bag"], r: 0, w: [PACK], see: ["rice-pack"] },
    { id: "rice-pack", t: "g", c: "1006", c6: "100630", n: "Rice — pre-packaged and labelled, up to 25 kg", k: ["rice", "chawal", "basmati", "packaged", "branded", "bag"], r: 500, w: [PACK], see: ["rice-loose"] },
    { id: "atta-loose", t: "g", c: "1101", c6: "110100", n: "Wheat flour (atta, maida) — loose, or bags above 25 kg", k: ["atta", "aata", "wheat flour", "maida", "flour", "gehu", "chakki"], r: 0, w: [PACK], see: ["atta-pack"] },
    { id: "atta-pack", t: "g", c: "1101", c6: "110100", n: "Wheat flour (atta, maida) — pre-packaged and labelled, up to 25 kg", k: ["atta", "aata", "wheat flour", "maida", "flour", "packaged", "branded"], r: 500, w: [PACK], see: ["atta-loose"] },
    { id: "besan", t: "g", c: "1106", n: "Besan (gram flour) — loose, or bags above 25 kg", k: ["besan", "gram flour", "chickpea flour"], r: 0, w: [PACK], see: ["besan-pack"] },
    { id: "besan-pack", t: "g", c: "1106", n: "Besan (gram flour) — pre-packaged and labelled, up to 25 kg", k: ["besan", "gram flour", "chickpea flour", "packaged", "branded"], r: 500, w: [PACK], see: ["besan"] },
    { id: "salt", t: "g", c: "2501", n: "Common salt", k: ["salt", "namak", "rock salt", "sendha"], r: 0 },
    { id: "sugar", t: "g", c: "1701", c6: "170199", n: "Sugar (refined, cane)", k: ["sugar", "cheeni", "chini", "shakkar"], r: 500 },
    { id: "edible-oil", t: "g", c: "1508", n: "Edible oils — groundnut, mustard, sunflower, palm", k: ["oil", "tel", "groundnut oil", "mustard oil", "sarson", "sunflower oil", "palm oil", "refined oil", "edible oil", "cooking oil"], r: 500,
      note: "Each oil has its own heading (1507–1515); the rate shown is the common edible-oil rate.", w: ["Choose the heading by oil type: groundnut 1508, palm 1511, sunflower 1512, coconut 1513, mustard 1514."] },
    { id: "coconut-oil", t: "g", c: "1513", n: "Coconut oil (edible)", k: ["coconut oil", "nariyal tel", "copra oil"], r: 500, v: true,
      w: ["Coconut oil sold as hair oil has long been disputed between 1513 and 3305. Both are listed at 5% here — confirm for your pack."], see: ["hair-oil"] },

    // ---- processed food and drinks
    { id: "confectionery", t: "g", c: "1704", n: "Sugar confectionery — toffees, candies (no cocoa)", k: ["toffee", "candy", "sweets", "mithai", "lollipop", "boiled sweets", "chewing gum"], r: 500, v: true,
      w: ["Indian sweets (mithai) made of milk, khoa or flour are often classified elsewhere (e.g. 2106) — check your product."], see: ["chocolate"] },
    { id: "chocolate", t: "g", c: "1806", n: "Chocolate and cocoa products", k: ["chocolate", "cocoa", "choco", "bar"], r: 500, see: ["confectionery"] },
    { id: "pasta", t: "g", c: "1902", n: "Pasta, noodles, vermicelli", k: ["pasta", "noodles", "maggi", "vermicelli", "sevai", "seviyan", "macaroni"], r: 500 },
    { id: "cornflakes", t: "g", c: "1904", n: "Cornflakes, muesli, puffed cereals", k: ["cornflakes", "muesli", "oats", "cereal", "flakes"], r: 500, v: true,
      w: ["Flattened rice (poha) and puffed rice (murmura) share this code but not this rate: nil when loose or in a bag above 25 kg, 5% in a labelled retail pack of 25 kg or less."], see: ["poha-loose", "poha-pack"] },
    // Notification 10/2025 serial 98 (nil) and 9/2025 Schedule I serial 121 (5%, pre-packaged and labelled)
    { id: "poha-loose", t: "g", c: "1904", n: "Poha, murmura (flattened or puffed rice) — loose, or bags above 25 kg", k: ["poha", "pohe", "aval", "chira", "flattened rice", "beaten rice", "murmura", "kurmura", "muri", "puffed rice"], r: 0, w: [PACK], see: ["poha-pack", "cornflakes"] },
    { id: "poha-pack", t: "g", c: "1904", n: "Poha, murmura (flattened or puffed rice) — pre-packaged and labelled, up to 25 kg", k: ["poha", "pohe", "aval", "chira", "flattened rice", "beaten rice", "murmura", "kurmura", "muri", "puffed rice", "packaged", "branded"], r: 500, w: [PACK], see: ["poha-loose", "cornflakes"] },
    { id: "bread", t: "g", c: "1905", c6: "190590", n: "Bread, pizza bread", k: ["bread", "pav", "bun", "pizza base", "pizza bread", "double roti"], r: 0, see: ["biscuits", "roti"] },
    { id: "roti", t: "g", c: "1905", n: "Roti, chapati, paratha, parotta, khakhra (Indian breads)", k: ["roti", "chapati", "paratha", "parotta", "khakhra", "phulka", "naan", "kulcha", "bhakri", "indian bread"], r: 0, v: true,
      note: "Indian breads by whatever name were made nil-rated from 22 Sep 2025 — confirm the exact entry covers your product.",
      w: ["Frozen or ready-to-cook paratha has been classified under 2106 in past rulings; confirm the current entry covers it."], see: ["bread"] },
    { id: "biscuits", t: "g", c: "1905", c6: "190531", n: "Biscuits, cookies, rusk", k: ["biscuit", "cookie", "rusk", "toast", "khari"], r: 500, see: ["bread"] },
    { id: "cake", t: "g", c: "1905", n: "Cakes, pastries", k: ["cake", "pastry", "bakery", "muffin"], r: 500,
      w: ["A cake sold from a bakery counter is goods; the same cake served in a café is part of restaurant service (SAC 9963)."], see: ["restaurant"] },
    { id: "jam", t: "g", c: "2007", n: "Jams, jellies, marmalade", k: ["jam", "jelly", "marmalade", "murabba"], r: 500, v: true },
    { id: "juice", t: "g", c: "2009", n: "Fruit and vegetable juices (no added gas)", k: ["juice", "ras", "fruit juice", "mango juice", "orange juice"], r: 500,
      w: ["Carbonated fruit drinks are 2202, at 40%. Still drinks based on fruit juice or pulp are 5%: tariff line 2202 99 21 or 2202 99 29 from 1 May 2026 (No. 01/2026), 2202 99 20 before."], see: ["aerated"] },
    { id: "sauce", t: "g", c: "2103", c6: "210320", n: "Ketchup, sauces, mayonnaise", k: ["ketchup", "sauce", "mayonnaise", "chutney", "condiment"], r: 500, v: true },
    { id: "icecream", t: "g", c: "2105", c6: "210500", n: "Ice cream", k: ["ice cream", "kulfi", "icecream", "frozen dessert"], r: 500,
      w: ["Ice cream served at a parlour that only sells pre-made ice cream is still a supply of goods — not restaurant service."] },
    { id: "namkeen", t: "g", c: "2106", c6: "210690", n: "Namkeen, bhujia, mixture", k: ["namkeen", "bhujia", "mixture", "farsan", "chivda", "sev", "snack"], r: 500,
      w: ["Potato chips and extruded snacks (kurkure-type) have separate entries under 2005 / 1904 — check your product."] },
    { id: "panmasala", t: "g", c: "2106", c6: "210690", n: "Pan masala", k: ["pan masala", "paan masala", "supari mix"], r: 4000, v: true,
      unit: "Printed retail price × 100 ÷ 140, per unit",
      note: "40% applies to supplies from 1 February 2026, on a value set by the printed retail price and not by your selling price (Rule 31D, CGST Rules): retail price × 100 ÷ 140. A ₹10 pack has a value of ₹7.14 and tax of ₹2.86, whatever you sell it for. Type that value; the line total is then the retail price, not what your buyer pays. Up to 31 January 2026 it was 28% plus cess: for an invoice of that time, use the old value, override the rate to 28 and enter the cess. GST compensation cess ended that day. Other levies on makers continue, so check current rules.",
      w: ["Gutka contains tobacco, so it is not this code: see heading 2403. That is also 40%, valued by the printed retail price."] },
    { id: "water", t: "g", c: "2201", n: "Packaged drinking water", k: ["water", "pani", "bisleri", "mineral water", "packaged water", "jar"], r: 500, v: true, see: ["aerated"] },
    { id: "aerated", t: "g", c: "2202", c6: "220210", n: "Aerated / carbonated drinks with added sugar", k: ["cold drink", "soft drink", "soda", "cola", "aerated", "carbonated", "pepsi", "fizzy"], r: 4000,
      w: ["Fruit juice (2009) and packaged drinking water (2201) are different entries at lower rates.", "Caffeinated and carbonated fruit drinks are also in the 40% bracket — check current rules."], see: ["juice", "water"] },
    { id: "plantmilk", t: "g", c: "2202", n: "Plant-based milk drinks (soy, almond, oat)", k: ["soy milk", "almond milk", "oat milk", "plant milk", "flavoured milk", "milkshake"], r: 500, v: true, see: ["milk"] },

    // ---- outside GST / exempt utilities
    { id: "liquor", t: "g", c: "2208", n: "Alcoholic liquor for human consumption", k: ["liquor", "alcohol", "whisky", "rum", "beer", "wine", "daru", "sharab"], ng: true,
      note: "Kept outside GST by Section 9(1) of the CGST Act; state excise and VAT apply instead. Do not charge GST on it.",
      w: ["Rectified spirit for industrial use is not 'for human consumption' and is under GST."] },
    { id: "fuel", t: "g", c: "2710", n: "Petrol, diesel (HSD), ATF", k: ["petrol", "diesel", "hsd", "fuel", "atf", "pump"], ng: true,
      note: "GST on petroleum crude, HSD, petrol, natural gas and ATF applies only from a date the Council recommends (Section 9(2) CGST Act); until then they are outside GST.",
      w: ["Lubricants and engine oil are under GST at 18% — only the listed fuels are outside."] },
    { id: "lpg", t: "g", c: "2711", n: "LPG — domestic household supply", k: ["lpg", "gas cylinder", "cooking gas", "cylinder", "indane"], r: 500,
      w: ["LPG for commercial / non-domestic use is 18% — the end use on the invoice decides."] },
    { id: "electricity", t: "g", c: "2716", n: "Electrical energy", k: ["electricity", "bijli", "power", "electric energy"], r: 0, note: "Exempt." },

    // ---- building materials, chemicals, FMCG
    { id: "cement", t: "g", c: "2523", c6: "252329", n: "Cement (portland, OPC, PPC)", k: ["cement", "opc", "ppc", "portland"], r: 1800 },
    { id: "medicine", t: "g", c: "3004", c6: "300490", n: "Medicines in measured doses (tablets, syrups)", k: ["medicine", "dawai", "dawa", "tablet", "syrup", "capsule", "drug", "pharma"], r: 500,
      note: "Some life-saving drugs are nil-rated — check the current list.", w: ["Food supplements and nutraceuticals are usually 2106, not 3004."] },
    { id: "fertiliser", t: "g", c: "3102", c6: "310210", n: "Urea and nitrogenous fertilisers", k: ["urea", "fertiliser", "fertilizer", "khad", "dap"], r: 500,
      w: ["DAP and complex fertilisers are 3105, not 3102."] },
    { id: "paint", t: "g", c: "3208", n: "Paints and varnishes", k: ["paint", "varnish", "enamel", "distemper", "primer"], r: 1800 },
    { id: "hair-oil", t: "g", c: "3305", c6: "330590", n: "Hair oil", k: ["hair oil", "baalon ka tel", "amla oil", "hair"], r: 500, see: ["coconut-oil"] },
    { id: "shampoo", t: "g", c: "3305", c6: "330510", n: "Shampoo", k: ["shampoo", "sachet"], r: 500 },
    { id: "toothpaste", t: "g", c: "3306", c6: "330610", n: "Toothpaste, tooth powder", k: ["toothpaste", "tooth powder", "manjan", "dentifrice"], r: 500 },
    { id: "agarbatti", t: "g", c: "3307", c6: "330741", n: "Agarbatti, dhoop", k: ["agarbatti", "incense", "dhoop", "dhoopbatti", "sambrani"], r: 500 },
    { id: "soap", t: "g", c: "3401", c6: "340111", n: "Toilet soap (bars, cakes)", k: ["soap", "sabun", "bath soap", "toilet soap"], r: 500,
      w: ["Laundry soap, detergent and liquid hand wash are not toilet soap bars — they sit in other lines and may carry 18%."], see: ["detergent"] },
    { id: "detergent", t: "g", c: "3402", n: "Detergent powder, washing liquid", k: ["detergent", "surf", "washing powder", "dishwash", "cleaner"], r: 1800, v: true, see: ["soap"] },
    { id: "plastic-bag", t: "g", c: "3923", c6: "392321", n: "Plastic carry bags and packing bags", k: ["plastic bag", "polythene", "carry bag", "poly bag", "pannie"], r: 1800 },
    { id: "tyre", t: "g", c: "4011", c6: "401110", n: "Car tyres (new pneumatic)", k: ["tyre", "tire", "car tyre"], r: 1800,
      w: ["Tractor tyres and tubes are a separate, lower-rated entry."] },
    { id: "eraser", t: "g", c: "4016", c6: "401692", n: "Erasers", k: ["eraser", "rubber", "stationery"], r: 0 },
    { id: "notebook", t: "g", c: "4820", c6: "482020", n: "Exercise books, notebooks", k: ["notebook", "exercise book", "copy", "register", "kapi", "stationery"], r: 0,
      w: ["Registers, diaries and account books are other subheadings of 4820 and not necessarily nil — read the subheading."] },
    { id: "books", t: "g", c: "4901", c6: "490199", n: "Printed books", k: ["book", "kitab", "textbook", "printed book"], r: 0 },
    { id: "newspaper", t: "g", c: "4902", n: "Newspapers, journals, periodicals", k: ["newspaper", "akhbar", "magazine", "periodical"], r: 0 },
    { id: "pencil", t: "g", c: "9609", c6: "960910", n: "Pencils, crayons", k: ["pencil", "crayon", "stationery"], r: 0 },

    // ---- textiles, apparel, footwear
    { id: "fabric", t: "g", c: "5208", n: "Cotton fabric (woven), sarees of cotton", k: ["fabric", "kapda", "cloth", "cotton fabric", "saree", "sari", "than"], r: 500,
      note: "The fibre decides the heading: cotton 5208–5212, silk 5007, man-made 5407/5408." },
    { id: "tshirt", t: "g", c: "6109", c6: "610910", n: "T-shirts of cotton (knitted)", k: ["tshirt", "t-shirt", "tee", "banian", "baniyan", "vest", "innerwear"], slab: { p: "apparel", lo: 500, hi: 1800 },
      w: ["The rate depends on the sale value of each piece — after any discount shown on the invoice, per piece not per set."] },
    { id: "shirt", t: "g", c: "6205", c6: "620520", n: "Men's shirts of cotton (woven)", k: ["shirt", "kameez", "formal shirt"], slab: { p: "apparel", lo: 500, hi: 1800 },
      w: ["Knitted shirts (polo, jersey) are Chapter 61, woven shirts Chapter 62 — same rate rule, different code."] },
    { id: "trousers", t: "g", c: "6203", c6: "620342", n: "Men's trousers, jeans of cotton (woven)", k: ["trouser", "pant", "jeans", "denim", "pyjama", "pajama"], slab: { p: "apparel", lo: 500, hi: 1800 } },
    { id: "womenswear", t: "g", c: "6204", n: "Women's suits, kurtas, salwar, dresses (woven)", k: ["kurta", "kurti", "salwar", "suit", "dress", "lehenga", "dupatta", "ladies"], slab: { p: "apparel", lo: 500, hi: 1800 },
      w: ["An unstitched dress material set is fabric (Chapters 50–55), not a garment."], see: ["fabric"] },
    { id: "footwear", t: "g", c: "6403", n: "Footwear — shoes, sandals, chappals", k: ["shoe", "sandal", "chappal", "slipper", "footwear", "joota", "juti", "mojari"], slab: { p: "footwear", lo: 500, hi: 1800 },
      note: "The heading depends on the outer sole and upper: rubber/plastic 6401–6402, leather upper 6403, textile upper 6404.", w: ["The rate is decided per pair on the sale value."] },

    // ---- jewellery, metals
    { id: "gold-jewel", t: "g", c: "7113", c6: "711319", n: "Gold jewellery", k: ["gold", "sona", "jewellery", "jewelry", "chain", "ring", "bangle", "necklace", "mangalsutra"], r: 300,
      w: ["Making charges billed by the jeweller selling the jewellery are part of its value and taxed at 3%; job-work making charges billed separately to another jeweller are a service at a different rate."] },
    { id: "silver-jewel", t: "g", c: "7113", c6: "711311", n: "Silver jewellery", k: ["silver", "chandi", "payal", "anklet", "jewellery"], r: 300 },
    { id: "gold-bar", t: "g", c: "7108", c6: "710812", n: "Gold — bars, coins (non-monetary)", k: ["gold bar", "gold coin", "bullion", "biscuit gold"], r: 300 },
    { id: "steel-bar", t: "g", c: "7214", n: "Steel bars and rods (TMT)", k: ["tmt", "steel bar", "sariya", "saria", "rod", "rebar"], r: 1800 },
    { id: "tiles", t: "g", c: "6907", n: "Ceramic floor and wall tiles", k: ["tiles", "tile", "ceramic", "vitrified"], r: 1800, v: true },

    // ---- appliances, electronics, vehicles
    { id: "ac", t: "g", c: "8415", c6: "841510", n: "Air conditioners (window, split)", k: ["ac", "air conditioner", "split ac", "window ac"], r: 1800 },
    { id: "fridge", t: "g", c: "8418", c6: "841821", n: "Household refrigerators", k: ["fridge", "refrigerator", "freezer"], r: 1800 },
    { id: "washing-machine", t: "g", c: "8450", n: "Washing machines (household)", k: ["washing machine", "washer"], r: 1800 },
    { id: "laptop", t: "g", c: "8471", c6: "847130", n: "Laptops, notebook computers", k: ["laptop", "computer", "notebook pc", "pc"], r: 1800 },
    { id: "mixer", t: "g", c: "8509", c6: "850940", n: "Mixer grinders, juicers (domestic)", k: ["mixer", "grinder", "mixie", "juicer", "blender"], r: 1800 },
    { id: "iron", t: "g", c: "8516", c6: "851640", n: "Electric irons", k: ["iron", "press", "electric iron"], r: 1800 },
    { id: "geyser", t: "g", c: "8516", c6: "851610", n: "Electric water heaters (geysers)", k: ["geyser", "water heater", "immersion rod"], r: 1800 },
    { id: "mobile", t: "g", c: "8517", c6: "851713", n: "Mobile phones, smartphones", k: ["mobile", "phone", "smartphone", "cell phone"], r: 1800,
      w: ["Chargers (8504) and earphones (8518) are not 8517 — use their own headings even when sold with the phone separately."], see: ["charger"] },
    { id: "charger", t: "g", c: "8504", n: "Mobile chargers, adapters", k: ["charger", "adapter", "power bank", "adaptor"], r: 1800, v: true, see: ["mobile"] },
    { id: "tv", t: "g", c: "8528", c6: "852872", n: "Television sets", k: ["tv", "television", "led tv", "smart tv"], r: 1800 },
    { id: "solar", t: "g", c: "8541", c6: "854143", n: "Solar PV modules / panels", k: ["solar", "solar panel", "pv module", "photovoltaic"], r: 500,
      w: ["Inverters and batteries for a solar system are separate goods (8504, 8507) unless supplied as a notified solar power generating system."] },
    { id: "sprinkler", t: "g", c: "8424", n: "Drip irrigation, sprinklers (agricultural)", k: ["drip", "sprinkler", "irrigation"], r: 500, v: true },
    { id: "tractor", t: "g", c: "8701", n: "Agricultural tractors", k: ["tractor"], r: 500, v: true, note: "Road tractors for semi-trailers are excluded — check the entry." },
    { id: "car-small", t: "g", c: "8703", n: "Small cars (petrol ≤1200 cc / diesel ≤1500 cc, length ≤4 m)", k: ["car", "hatchback", "small car", "compact"], r: 1800, v: true,
      w: ["Engine capacity and length both decide — a car above either limit falls in the 40% bracket."], see: ["car-big", "car-ev"] },
    { id: "car-big", t: "g", c: "8703", n: "Larger cars, SUVs (above small-car limits)", k: ["car", "suv", "sedan", "luxury car"], r: 4000, v: true, see: ["car-small", "car-ev"] },
    { id: "car-ev", t: "g", c: "8703", n: "Electric cars and vehicles", k: ["ev", "electric car", "electric vehicle", "e-rickshaw", "electric scooter"], r: 500, see: ["car-small"] },
    { id: "bike-small", t: "g", c: "8711", n: "Motorcycles, scooters ≤350 cc", k: ["motorcycle", "bike", "scooter", "two wheeler"], r: 1800, see: ["bike-big"] },
    { id: "bike-big", t: "g", c: "8711", n: "Motorcycles above 350 cc", k: ["motorcycle", "superbike", "bike"], r: 4000, see: ["bike-small"] },
    { id: "bicycle", t: "g", c: "8712", c6: "871200", n: "Bicycles (non-motorised)", k: ["bicycle", "cycle", "saikil"], r: 500 },
    { id: "autoparts", t: "g", c: "8708", n: "Parts of motor vehicles", k: ["spare parts", "auto parts", "brake", "clutch", "bumper", "silencer"], r: 1800,
      w: ["Parts with their own heading (tyres 4011, batteries 8507, lamps) are classified there, not 8708.", "Tractor parts named in the schedule (brakes, clutch, gear box, radiator, silencer, wheels) are 5%."] },
    { id: "spectacles", t: "g", c: "9004", n: "Corrective spectacles", k: ["spectacles", "chashma", "glasses", "specs", "lens"], r: 500, v: true,
      w: ["Sunglasses and fashion goggles are not corrective spectacles."] },
    { id: "thermometer", t: "g", c: "9025", n: "Clinical thermometers", k: ["thermometer", "medical device"], r: 500, v: true },
    { id: "furniture", t: "g", c: "9403", c6: "940360", n: "Wooden furniture", k: ["furniture", "table", "almirah", "cupboard", "bed", "wooden"], r: 1800,
      w: ["Seats and chairs are 9401, not 9403. Bamboo and cane furniture carry a lower rate."] },
    { id: "toothbrush", t: "g", c: "9603", c6: "960321", n: "Toothbrushes", k: ["toothbrush", "brush"], r: 500 },
    { id: "sanitary", t: "g", c: "9619", c6: "961900", n: "Sanitary napkins, pads", k: ["sanitary", "napkin", "pad", "menstrual"], r: 0,
      w: ["Baby diapers share subheading 961900 but are taxed — same code, different rate."], see: ["diaper"] },
    { id: "diaper", t: "g", c: "9619", c6: "961900", n: "Diapers (baby, adult)", k: ["diaper", "nappy", "pampers"], r: 500, v: true, see: ["sanitary"] },

    // ---- services (SAC)
    { id: "restaurant", t: "s", c: "9963", c6: "996331", n: "Restaurant, café, dhaba, takeaway and delivery", k: ["restaurant", "cafe", "dhaba", "hotel food", "food", "takeaway", "canteen", "eatery", "mess", "bhojanalaya"], r: 500, itc: false,
      w: ["5% applies only if you do not claim input tax credit. 18% with ITC is for restaurants in 'specified premises' (hotels whose room tariff is above the hotel limit).", "Food sold as packaged goods across the counter (namkeen, sweets in boxes) is a supply of goods at the goods rate."], see: ["cake", "catering"] },
    { id: "catering", t: "s", c: "9963", n: "Outdoor catering", k: ["catering", "caterer", "tiffin", "party food", "event food"], r: 500, itc: false, v: true, see: ["restaurant"] },
    { id: "hotel", t: "s", c: "9963", c6: "996311", n: "Hotel rooms, guest house, lodge", k: ["hotel", "room", "lodge", "guest house", "homestay", "accommodation", "dharamshala"], slab: { p: "hotel", lo: 500, hi: 1800 }, itc: false,
      w: ["The slab is set by the value charged per unit per day — including extra-bed charges — not the published tariff.", "Below the limit the 5% rate is without ITC."] },
    { id: "legal", t: "s", c: "9982", n: "Legal services by an advocate", k: ["lawyer", "advocate", "vakil", "legal"], r: 1800,
      note: "When supplied to a business entity, the recipient pays GST under reverse charge (Notification No. 13/2017-Central Tax (Rate)), so the advocate does not charge it on the invoice." },
    { id: "ca", t: "s", c: "9982", n: "Accounting, audit, bookkeeping, tax filing", k: ["ca", "accountant", "audit", "bookkeeping", "tax filing", "itr", "gst filing"], r: 1800 },
    { id: "software", t: "s", c: "9983", c6: "998314", n: "Software development, website design", k: ["software", "website", "app development", "it services", "web design", "coding"], r: 1800,
      w: ["Exports of services meeting Section 2(6) of the IGST Act are zero-rated — do not charge 18% to a foreign client if the conditions are met."] },
    { id: "consulting", t: "s", c: "9983", c6: "998311", n: "Management and business consulting", k: ["consulting", "consultant", "advisory"], r: 1800 },
    { id: "advertising", t: "s", c: "9983", n: "Advertising, digital marketing", k: ["advertising", "ads", "digital marketing", "social media", "branding", "hoarding"], r: 1800 },
    { id: "photo", t: "s", c: "9983", n: "Photography and videography", k: ["photography", "photographer", "video", "wedding shoot", "studio"], r: 1800 },
    { id: "security", t: "s", c: "9985", n: "Security guard services", k: ["security", "guard", "watchman", "chowkidar"], r: 1800, v: true,
      note: "When a non-body-corporate supplier serves a registered business, tax is often payable by the recipient under reverse charge — check current rules." },
    { id: "manpower", t: "s", c: "9985", n: "Manpower supply, housekeeping", k: ["manpower", "staffing", "housekeeping", "labour supply", "cleaning"], r: 1800 },
    { id: "tour", t: "s", c: "9985", c6: "998552", n: "Tour operator services", k: ["tour", "travel agent", "tour package", "yatra", "holiday"], r: 500, itc: false, v: true },
    { id: "event", t: "s", c: "9985", n: "Event management, tent and decoration", k: ["event", "tent", "decoration", "shamiana", "wedding planner", "mandap"], r: 1800 },
    { id: "repair", t: "s", c: "9987", n: "Repair and maintenance (vehicles, appliances, phones)", k: ["repair", "service", "mechanic", "garage", "servicing", "maintenance"], r: 1800,
      w: ["If you bill parts and labour together as one job, it is a composite supply taxed at the rate of the principal supply (Section 8 of the CGST Act). Billed separately, parts take their own goods rate."], see: ["autoparts"] },
    { id: "tailoring", t: "s", c: "9988", n: "Tailoring, stitching services", k: ["tailor", "darzi", "stitching", "alteration", "silai"], r: 500, v: true, see: ["shirt"] },
    { id: "salon", t: "s", c: "9997", n: "Salon, barber, beauty parlour, spa", k: ["salon", "barber", "parlour", "parlor", "spa", "haircut", "nai", "beauty"], r: 500, itc: false },
    { id: "gym", t: "s", c: "9997", n: "Gym, fitness centre, yoga", k: ["gym", "fitness", "yoga", "health club", "zumba"], r: 500, itc: false },
    { id: "laundry", t: "s", c: "9997", n: "Laundry, dry cleaning, ironing", k: ["laundry", "dry cleaning", "dhobi", "ironing", "istri", "press"], r: 1800, v: true },
    { id: "gta", t: "s", c: "9965", n: "Goods transport by road (GTA, with consignment note)", k: ["transport", "truck", "gta", "lorry", "freight", "transporter", "bilty"], r: 500, itc: false, v: true,
      note: "Applies to a goods transport agency issuing a consignment note. Who pays (forward or reverse charge) and the with-ITC alternative rate depend on current rules — check before invoicing.",
      w: ["A truck owner hiring out the vehicle without a consignment note is not a GTA."] },
    { id: "courier", t: "s", c: "9968", c6: "996812", n: "Courier services", k: ["courier", "parcel", "delivery", "shipping"], r: 1800, see: ["delivery-app"] },
    { id: "delivery-app", t: "s", c: "9968", n: "Delivery through an e-commerce app by someone not liable to register, or of goods sold through an app", k: ["delivery", "app delivery", "delivery boy", "rider", "last mile", "e-commerce", "ecommerce"], r: 500, itc: false,
      note: "From 1 November 2026 (Notifications 06/2026 and 09/2026-Central Tax (Rate)). For an earlier supply, check the rule of that time.",
      w: ["If you deliver through an app and are not liable to register for GST, the app pays this tax. You charge none.",
        "Courier and postal services are not in this entry. Courier stays at 18%.",
        "If you are liable to register, your delivery through an app is in this entry only when the goods were sold through an e-commerce operator. Any other delivery is not in this entry — confirm its rate."], see: ["courier"] },
    { id: "cab", t: "s", c: "9964", n: "Cab, taxi, radio taxi (passenger transport)", k: ["cab", "taxi", "auto rickshaw", "ride"], r: 500, itc: false, v: true },
    { id: "air", t: "s", c: "9964", n: "Air travel — economy class", k: ["air ticket", "flight", "airline", "economy"], r: 500, v: true },
    { id: "rent-commercial", t: "s", c: "9972", c6: "997212", n: "Renting of shop, office, godown", k: ["rent", "shop rent", "office rent", "godown", "warehouse", "lease", "kiraya", "commercial property"], r: 1800, see: ["rent-residential"] },
    { id: "rent-residential", t: "s", c: "9972", n: "Renting of residential dwelling for use as residence", k: ["rent", "house rent", "flat", "residential", "kiraya"], r: 0, v: true,
      w: ["Exempt when let to an individual for residence. When let to a registered person, the tenant pays GST under reverse charge — check current rules."], see: ["rent-commercial"] },
    { id: "works-contract", t: "s", c: "9954", n: "Construction works contract (general)", k: ["contractor", "construction", "civil work", "works contract", "thekedar"], r: 1800, v: true,
      note: "Residential and affordable-housing projects have their own special rates — check current rules." },
    { id: "coaching", t: "s", c: "9992", c6: "999293", n: "Coaching, tuition, commercial training", k: ["coaching", "tuition", "classes", "training", "institute", "tutor"], r: 1800, see: ["school"] },
    { id: "school", t: "s", c: "9992", n: "School education (pre-school to higher secondary)", k: ["school", "education", "pre-school", "nursery"], r: 0, note: "Exempt.", see: ["coaching"] },
    { id: "health", t: "s", c: "9993", n: "Healthcare by a clinic, hospital, doctor", k: ["doctor", "clinic", "hospital", "health", "diagnostic", "lab test"], r: 0, note: "Exempt.",
      w: ["Cosmetic and plastic surgery (not reconstructive) is not covered by the healthcare exemption."] },
    { id: "cinema", t: "s", c: "9996", n: "Cinema admission tickets", k: ["cinema", "movie", "film", "ticket", "theatre"], slab: { p: "cinema", lo: 500, hi: 1800 }, v: true },
    { id: "insurance", t: "s", c: "9971", n: "Life and health insurance (individual policies)", k: ["insurance", "life insurance", "health insurance", "bima", "policy", "mediclaim"], r: 0,
      w: ["Group policies and general insurance (vehicle, fire, shop) remain taxable at 18%."], see: ["bank"] },
    { id: "bank", t: "s", c: "9971", n: "Bank charges, financial services, general insurance", k: ["bank", "bank charges", "processing fee", "general insurance", "vehicle insurance", "fire insurance", "broker"], r: 1800 },
    { id: "telecom", t: "s", c: "9984", n: "Telecom, internet, broadband", k: ["internet", "broadband", "recharge", "telecom", "wifi", "dth"], r: 1800 },
    { id: "commission", t: "s", c: "9961", n: "Commission agent, broker (wholesale trade)", k: ["commission", "broker", "dalal", "agent", "arhtiya"], r: 1800, v: true,
      w: ["Commission agents for agricultural produce can be exempt — check current rules."] }
  ];

  var api = { PARAMS: PARAMS, ENTRIES: E, AS_OF: "2026-11-01" };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.GSTDATA = api;
})(this);
