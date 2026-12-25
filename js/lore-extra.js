// Лор: «Цивилизационные векторы» (бывшие «Идеологии») и «Корпорации» — без калькулятора и правил ГМа.
// Подключается до js/site.js, которая вызывает KGLoreExtra.renderIdeoLore / renderCorpLore.
(function () {
  "use strict";
  const h = (tag, props, ...kids) => {
    const e = document.createElement(tag);
    if (props) for (const k in props) {
      const v = props[k]; if (v == null || v === false) continue;
      if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else if (k === "html") e.innerHTML = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : String(c));
    return e;
  };
  const IDEO_POS = { top: [200, 46], "left-mid": [122, 182], "right-mid": [278, 182], left: [44, 318], "bottom-mid": [200, 318], right: [356, 318], center: [200, 228] };

  // тексты — из документа «Государство» (раздел «Цивилизационный вектор»)
  const KIND = { purity: "вершина", harmony: "вершина", supremacy: "вершина", divinity: "гибрид Чистоты и Гармонии", voracity: "гибрид Превосходства и Гармонии", mastery: "гибрид Чистоты и Превосходства", balance: "центр схемы" };

  async function renderIdeoLore(el) {
    el.innerHTML = "";
    let lore = null, L = null;
    try { lore = await fetch("data/ideologies.json", { cache: "no-cache" }).then(r => (r.ok ? r.json() : null)); } catch (e) { lore = null; }
    try { L = await window.KG.lore(); } catch (e) { L = null; }
    if (!lore || !Array.isArray(lore.list)) { el.append(h("p", { class: "mech-note", text: "Не удалось загрузить описание векторов." })); return; }
    const list = lore.list, byId = {}; list.forEach(x => (byId[x.id] = x));
    const countries = id => (L ? L.states.filter(s => (s.passport || {}).Идеология === list.find(x => x.id === id).name) : []);
    const go = id => { const t = document.getElementById("ideo-" + id); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); };
    const icon = (x, cls) => h("img", { class: cls || "ideo-ico", src: "assets/ideology/" + x.id + ".png", alt: "", loading: "lazy" });

    el.append(h("div", { class: "rich", "data-edit": "lore.vec.intro", "data-label": "Векторы: вступление" }, h("p", { class: "lead", text: "Уходя из затопленных городов, люди спорили о том, что взять с собой. Спустя столетие спор продолжается. Семь векторов предлагают семь ответов на вопрос, что стоит спасти в человеке и что придётся изменить." })));

    // схема-треугольник
    const P = id => IDEO_POS[(byId[id] || {}).pos] || [200, 228];
    const NS = "http://www.w3.org/2000/svg";
    const s = (tag, attrs, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); kids.forEach(k => e.append(k)); return e; };
    const tri = [IDEO_POS.top, IDEO_POS.left, IDEO_POS.right].map(p => p.join(",")).join(" ");
    const defs = s("defs", {}, s("clipPath", { id: "ideoTri" }, s("polygon", { points: tri })));
    const glow = ["purity", "supremacy", "harmony"].filter(id => byId[id]).map(id => {
      defs.append(s("radialGradient", { id: "ideoG-" + id }, s("stop", { offset: "0", "stop-color": byId[id].color, "stop-opacity": ".75" }), s("stop", { offset: "1", "stop-color": byId[id].color, "stop-opacity": "0" })));
      const [x, y] = P(id); return s("circle", { cx: x, cy: y, r: 240, fill: "url(#ideoG-" + id + ")" });
    });
    const svg = s("svg", { viewBox: "-24 0 448 380", class: "ideo-tri", role: "img", "aria-label": "Схема цивилизационных векторов: треугольник" }, defs,
      s("polygon", { points: tri, fill: "#0a1426" }), s("g", { "clip-path": "url(#ideoTri)" }, ...glow),
      ...(lore.axes || []).map(a => { const [x1, y1] = P(a.a), [x2, y2] = P(a.b); return s("line", { x1, y1, x2, y2, class: "ideo-axis" }); }),
      s("polygon", { points: tri, class: "ideo-edge" }));
    for (const x of list) {
      const [cx, cy] = P(x.id), big = x.pos === "center" ? 25 : 28;
      const g = s("g", { class: "ideo-node", tabindex: "0", role: "button", "aria-label": x.name },
        s("image", { href: "assets/ideology/" + x.id + ".png", x: cx - big, y: cy - big, width: big * 2, height: big * 2 }),
        s("text", { x: cx, y: cy + big + 18, "text-anchor": "middle", fill: x.color }, x.name));
      g.addEventListener("click", () => go(x.id));
      g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(x.id); } });
      svg.append(g);
    }
    const axes = h("div", { class: "ideo-axes" }, h("h3", { text: "Оси противостояния" }),
      (lore.axes || []).map(a => h("div", { class: "ideo-axis-row" },
        h("b", { text: a.name }), h("span", { class: "q", text: a.q }),
        h("div", { class: "pair" },
          h("button", { class: "ideo-chip", style: "--c:" + byId[a.a].color, onclick: () => go(a.a) }, icon(byId[a.a], "ideo-chip-ico"), byId[a.a].name, h("small", { text: a.a_note })),
          h("span", { class: "vs", text: "↔" }),
          h("button", { class: "ideo-chip", style: "--c:" + byId[a.b].color, onclick: () => go(a.b) }, icon(byId[a.b], "ideo-chip-ico"), byId[a.b].name, h("small", { text: a.b_note }))))),
      h("p", { class: "mech-note", text: "Каждый гибрид противостоит вершине напротив." }));
    el.append(h("div", { class: "ideo-top" }, h("div", { class: "ideo-tri-wrap" }, svg), axes));

    // карточки
    const cards = h("div", { class: "ideo-cards" });
    for (const x of list) {
      const v = x, cs = countries(x.id);
      cards.append(h("article", { class: "ideo-card", id: "ideo-" + x.id, style: "--c:" + x.color },
        h("header", null, icon(x), h("div", null, h("h3", { "data-edit-text": "lore.ideo." + x.id + ".name", text: x.name }),
          h("div", { class: "ideo-meta", text: [x.en, KIND[x.id], x.opposite ? "антагонист — " + byId[x.opposite].name : ""].filter(Boolean).join(" · ") }))),
        h("p", { class: "ideo-desc", "data-edit-text": "lore.ideo." + x.id + ".desc", text: v.desc }),
        h("dl", null, h("dt", { text: "Почему случилась Великая ошибка" }), h("dd", { "data-edit-text": "lore.ideo." + x.id + ".blame", text: v.blame }), h("dt", { text: "Голос улицы" }), h("dd", { "data-edit-text": "lore.ideo." + x.id + ".real", text: v.real }),
          h("dt", { text: "Влияние на государство" }), h("dd", { "data-edit-text": "lore.ideo." + x.id + ".state", text: v.state }),
          h("dt", { text: "Государства с этим вектором: " + cs.length }),
          h("dd", { class: "vec-states" }, cs.length ? cs.map((s, i) => [i ? ", " : "", h("a", { href: "#wiki/lore/states/" + s.id, text: String(s.title).replace(/\s*[—(].*$/, "") })]).flat() : "пока нет"))));
    }
    el.append(h("h2", { class: "ideo-h", text: "Семь векторов" }), cards,
      h("p", { class: "mech-note" }, "Особые действия за АВ описаны в разделе ", h("a", { href: "#wiki/mech/state/vector", text: "Политика и АВ" }), "."));
  }

  async function renderCorpLore(el) {
    el.innerHTML = "";
    let L = null; try { L = await window.KG.lore(); } catch (e) { L = null; }
    const corps = (L && L.corps) || [];
    el.append(h("div", { class: "rich", "data-edit": "lore.corp.intro", "data-label": "Корпорации: вступление" }, h("p", { class: "lead", text: "После Великой ошибки государства потеряли берега, столицы и казну. За стенами заводов переждали потоп те, кто умел чинить насосы, хранить зерно и прокладывать кабель. Сегодня их компании заключают договоры с целыми государствами." }),
      h("p", null, "Компании работают самостоятельно. Их специализация и масштаб открыты всем. Вклад в выпуск и налоги видят владелец страны и ГМ. ", h("a", { href: "#wiki/mech/indicators/companies", text: "Как это работает" }), ".")));
    const byId = {}; corps.forEach(c => (byId[c.id] = c));
    const link = c => h("a", { href: "#wiki/lore/corporations/" + c.id, text: c.title });
    const top = corps;
    const tbl = h("table", { class: "mt corp-list" }, h("thead", null, h("tr", null, ["Корпорация", "Отрасль", "Регион", "Масштаб"].map(t => h("th", { text: t })))),
      h("tbody", null, top.map(c => {
        const p = c.passport || {}, kids = (c.kids || []).map(k => byId[k]).filter(Boolean);
        return h("tr", null,
          h("td", null, link(c), h("br"), h("small", { class: "sub", text: p["Специализация"] || c.sub || "" }),
            kids.length ? h("details", { class: "corp-kids" }, h("summary", { text: "подразделения: " + kids.length }), h("ul", null, kids.map(k => h("li", null, link(k))))) : null),
          h("td", { class: "tag", text: p["Отрасль"] || "—" }), h("td", { class: "tag", text: p["Регион"] || "—" }), h("td", { class: "tag", text: p["Масштаб"] || "—" }));
      })));
    
    const input=h("input",{type:"search",placeholder:"Компания, регион или специализация","aria-label":"Поиск корпораций"})
    const status=h("small",{"aria-live":"polite"})
    const filter=()=>{
      const norm=t=>t.toLowerCase().replaceAll("ё","е")
      const term=norm(input.value.trim())
      let total=0
      for(const row of tbl.tBodies[0].rows){
        row.hidden=!norm([...row.cells].map(c=>c.textContent).join(" ")).includes(term)
        if(!row.hidden)total++
      }
      status.textContent="Показано "+total+" из "+top.length
    }
    input.addEventListener("input",filter)
    el.append(h("div",{class:"company-tools"},input,status),h("div", { class: "mt-scroll" }, tbl))
    filter()
  
  }

  window.KGLoreExtra = { renderIdeoLore, renderCorpLore };
})();
