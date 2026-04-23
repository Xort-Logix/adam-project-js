
(() => {
/** v4.3, stealth apply, zero flicker, fast inputs then hidden confirm **/

  const PICKER_SEL = "#location_dashboard-datepicker-dashboard_header_range";
  const PRESETS = new Set(["This Week","Last Week","Last 7 Days","This Month","This Year"]);

  const sleep = (ms)=>new Promise(r=>setTimeout(r,ms));
  const qs  = (s,r=document)=>r.querySelector(s);
  const qsa = (s,r=document)=>Array.from(r.querySelectorAll(s));
  const pad2 = n=>String(n).padStart(2,"0");
  const log  = (...a)=>{ try{ console.debug("[range-persist:v4.3]",...a);}catch{} };

  // stealth, hide popovers while applying
  function stealthOn(){
    if (qs("#rp-stealth")) return;
    const css = document.createElement("style");
    css.id = "rp-stealth";
    css.textContent = `
      .v-binder-follower-container,
      .n-date-panel,
      .n-popover,
      .n-dropdown {
        opacity:0 !important;
        visibility:hidden !important;
        pointer-events:none !important;
      }
    `;
    document.head.appendChild(css);
  }
  function stealthOff(){
    const css = qs("#rp-stealth");
    if (css) css.remove();
  }

  const navEntry = performance.getEntriesByType?.("navigation")?.[0];
  const isReload = navEntry && navEntry.type === "reload";

  async function getLocationId(){
    try{
      if (window.AppUtils?.Utilities?.getCurrentLocation) {
        const loc = await AppUtils.Utilities.getCurrentLocation();
        if (loc?.id) return loc.id;
      }
    }catch{}
    const p = location.pathname.split("/");
    const i = p.indexOf("location");
    return i > -1 ? p[i+1] : "no-location";
  }

  let STORAGE_KEY = null;
  const getSaved = ()=>{ try{ return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); }catch{ return null; } };
  const savePreset = obj => { try{ localStorage.setItem(STORAGE_KEY, JSON.stringify({...obj, ts: Date.now()})); }catch{} };

  function openPicker(picker){
    const tgt = qs(".n-input__suffix", picker) || qs(".n-input", picker) || picker;
    try{ tgt.click(); }catch{}
    return true;
  }

  // inputs, read and write without focus
  function getRangeInputs(){
    const wrap = qs(PICKER_SEL);
    if (!wrap) return [null,null];
    const ins = qsa("input", wrap);
    return [ins[0]||null, ins[1]||null];
  }
  function setNativeValue(inp, val){
    const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    d && d.set.call(inp, val);
  }
  function fireInpEvents(inp){
    inp.dispatchEvent(new Event("input",{bubbles:true}));
    inp.dispatchEvent(new Event("change",{bubbles:true}));
  }
  async function typeISO(inp, iso){
    if (!inp) return false;
    inp.removeAttribute("readonly");
    setNativeValue(inp, iso);
    fireInpEvents(inp);
    await sleep(60);
    return true;
  }
  function parseDisplayToISO(v){
    if (!v) return null;
    const t = v.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
    const d = new Date(t);
    if (!isNaN(d)) return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
    return null;
  }
  function readInputsISO(){
    const [a,b] = getRangeInputs();
    return {start: parseDisplayToISO(a?.value||""), end: parseDisplayToISO(b?.value||"")};
  }

  // panel helpers for rare fallback
  function panel(){
    return qsa(".n-date-panel.n-date-panel--daterange").filter(p => p.offsetParent !== null).at(-1) || null;
  }
  function findConfirm(p){
    return qsa(".n-date-panel-actions__suffix .n-button", p)
      .find(b => b.querySelector(".n-button__content")?.textContent?.trim() === "Confirm");
  }

  // cell fallback, still hidden
  function monthTextToYM(txt){
    const map = {January:1,February:2,March:3,April:4,May:5,June:6,July:7,August:8,September:9,October:10,November:11,December:12,
                 Jan:1,Feb:2,Mar:3,Apr:4,May_:5,Jun:6,Jul:7,Aug:8,Sep:9,Oct:10,Nov:11,Dec:12};
    const t = txt.trim().replace(/^May$/,"May_");
    const [mon, year] = t.split(" ");
    return {y:+year, m: map[mon]};
  }
  function ymCmp(a,b){ return a.y!==b.y ? (a.y<b.y?-1:1) : (a.m<b.m?-1:(a.m>b.m?1:0)); }
  async function navToYM(cal,target){
    let guard=24;
    const prev=qs(".n-date-panel-month__prev", cal);
    const next=qs(".n-date-panel-month__next", cal);
    let cur = monthTextToYM(qs(".n-date-panel-month__text", cal).textContent);
    while(ymCmp(cur,target)!==0 && guard-- > 0){
      try{ (ymCmp(cur,target)===1 ? prev : next).click(); }catch{}
      await sleep(80);
      cur = monthTextToYM(qs(".n-date-panel-month__text", cal).textContent);
    }
  }
  function clickDay(cal, y,m,d){
    const sel = `[data-date="${y}-${pad2(m)}-${pad2(d)}"], [aria-label*="${y}"]`;
    const try1 = cal.querySelector(sel);
    const cell = try1 || qsa(".n-date-panel-date", cal).find(x => x.textContent.trim()===String(d));
    const trg = cell && (qs(".n-date-panel-date__trigger", cell) || cell);
    if (!trg) return false;
    try{ trg.click(); }catch{}
    return true;
  }
  async function cellFallback(startISO,endISO){
    const p = panel(); if(!p) return false;
    const left  = qs(".n-date-panel-calendar--start", p);
    const right = qs(".n-date-panel-calendar--end",   p);
    if (!left || !right) return false;

    const [sy,sm,sd] = startISO.split("-").map(Number);
    const [ey,em,ed] = endISO.split("-").map(Number);
    const same = (sy===ey && sm===em);

    await navToYM(left, {y:sy,m:sm}); await sleep(80);
    clickDay(left, sy,sm,sd);          await sleep(80);

    if (same) {
      clickDay(left, ey,em,ed);        await sleep(80);
    } else {
      await navToYM(right,{y:ey,m:em});await sleep(80);
      clickDay(right,ey,em,ed) || clickDay(left,ey,em,ed);
      await sleep(80);
    }
    return true;
  }

  // apply, stealth wrapped
  async function applyPreset(label){
    const picker = qs(PICKER_SEL); if (!picker) return false;
    stealthOn();
    try{
      openPicker(picker); await sleep(120);
      const p = panel(); if(!p) return false;
      const btn = qsa(".n-date-panel-actions__prefix .n-button", p)
        .find(b => b.querySelector(".n-button__content")?.textContent?.trim() === label);
      if (!btn) return false;
      btn.click(); await sleep(120);
      findConfirm(p)?.click(); await sleep(140);
      return true;
    } finally { stealthOff(); }
  }

  async function applyAbsolute(startISO,endISO){
    const picker = qs(PICKER_SEL); if (!picker) return false;
    stealthOn();
    try{
      // fast path, type into inputs, no focus
      openPicker(picker); await sleep(100);
      const [a,b] = getRangeInputs();
      if (a && b) {
        await typeISO(a, startISO);
        await typeISO(b, endISO);
        const p = panel();
        if (p) { findConfirm(p)?.click(); }
        await sleep(140);
        const got = readInputsISO();
        if (got.start===startISO && got.end===endISO) return true;
      }
      // fallback to cells, still hidden
      await cellFallback(startISO,endISO);
      const p2 = panel(); if (p2) findConfirm(p2)?.click();
      await sleep(140);
      return true;
    } finally { stealthOff(); }
  }

  // save on Confirm using input values, silent
  let lastPreset = null;
  document.addEventListener("click",(e)=>{
    const btn = e.target.closest(".n-date-panel-actions__prefix .n-button, .n-date-panel-actions__suffix .n-button");
    if (!btn) return;
    const label = btn.querySelector(".n-button__content")?.textContent?.trim();
    if (!label) return;

    if (PRESETS.has(label)) { lastPreset = label; return; }

    if (label === "Confirm"){
      const {start,end} = readInputsISO();
      if (lastPreset && PRESETS.has(lastPreset)) {
        savePreset({type:"preset", label:lastPreset});
        lastPreset = null;
      } else if (start && end) {
        savePreset({type:"absolute", start, end});
      }
    }
  }, true);

  // once per URL
  function urlKey(){ return location.pathname + "::" + (location.search||""); }
  function onceKey(){ return `ghl.range.once.${urlKey()}`; }
  function markOnce(){ sessionStorage.setItem(onceKey(),"1"); }
  function wasOnce(){ return sessionStorage.getItem(onceKey()) === "1"; }
  function clearOnce(){ sessionStorage.removeItem(onceKey()); }
  if (isReload) { clearOnce(); }

  // auto apply, stealth
  let applying=false;
  async function autoApply(tag){
    if (applying) return;
    const saved = getSaved();
    if (!saved) return;
    if (wasOnce()) return;

    let tries=50;
    while (!qs(PICKER_SEL) && tries-- > 0) { await sleep(40); }
    const picker = qs(PICKER_SEL); if (!picker) return;

    applying = true;
    try{
      let ok = false;
      if (saved.type==="preset" && PRESETS.has(saved.label)) ok = await applyPreset(saved.label);
      else if (saved.type==="absolute") ok = await applyAbsolute(saved.start, saved.end);
      markOnce();
      log("applied", saved, "ok?", ok, tag);
    } finally {
      setTimeout(()=>{ applying=false; }, 200);
    }
  }

  function hookHistory(){
    const _push = history.pushState, _replace = history.replaceState;
    function onNav(){ clearOnce(); setTimeout(()=>autoApply("history"), 120); }
    history.pushState = function(){ _push.apply(this, arguments); onNav(); };
    history.replaceState = function(){ _replace.apply(this, arguments); onNav(); };
    window.addEventListener("popstate", onNav);
  }

  // console helpers
  window.__rangePresetSetAbs = async (s,e)=>{ if(!STORAGE_KEY) return console.warn("Location not ready"); savePreset({type:"absolute",start:s,end:e}); clearOnce(); await autoApply("console-abs"); };
  window.__rangePresetGet    = ()=> STORAGE_KEY ? (getSaved()||null) : (console.warn("Location not ready"), null);
  window.__rangePresetReset  = ()=>{ if(!STORAGE_KEY) return console.warn("Location not ready"); localStorage.removeItem(STORAGE_KEY); clearOnce(); console.log("range preset cleared"); };
  window.__rangePresetSilent = (on=true)=> on ? stealthOn() : stealthOff();

  (async()=>{
    const locId = await getLocationId();
    STORAGE_KEY = `ghl.dashboard.rangePreset.${locId}`;
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", ()=>autoApply("dom-ready"), {once:true});
    } else {
      autoApply("dom-ready");
    }
    hookHistory();
  })();

})();

