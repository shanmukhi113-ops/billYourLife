const $ = s => document.querySelector(s);
const MULT = { week: 1, month: 4, year: 52 };
const BASE = [["Coffee cups",9,3],["Doomscrolling hours",14,2],["Meetings that could be emails",6,4],["2am snacks",2,3],
  ["Workouts skipped",3,5],["Good sleeps (credit)",4,-6],["Bugs squashed (credit)",7,-3],["Compliments given (credit)",5,-2]];
const S = { period:"week", paper:"#FFF6E0", font:"'Special Elite'", width:"340", items:[] };
let uid = 0;
S.items = BASE.map(([name,b,price]) => ({ id:uid++, name, base:b, qty:b, price, on:true }));

const esc = t => String(t).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const cur = () => $("#cur").value;
const money = n => (n < 0 ? "-" : "") + cur() + Math.abs(n).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const hash = s => [...s].reduce((a,c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

function range() {
  const d = new Date(), f = o => d.toLocaleDateString("en-GB", o);
  if (S.period === "year") return String(d.getFullYear());
  if (S.period === "month") return f({ month:"long", year:"numeric" });
  const m = new Date(d); m.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  const e = new Date(m); e.setDate(m.getDate() + 6);
  const g = x => x.toLocaleDateString("en-GB", { day:"numeric", month:"short" });
  return g(m) + " - " + g(e);
}

function renderItems() {
  $("#items").innerHTML = S.items.map(i => `
    <div class="item" data-id="${i.id}">
      <input type="checkbox" data-k="on" ${i.on ? "checked" : ""} aria-label="Include">
      <input data-k="name" value="${esc(i.name)}" aria-label="Item name">
      <input data-k="qty" type="number" min="0" value="${i.qty}" aria-label="Quantity">
      <input data-k="price" type="number" step="0.5" value="${i.price}" aria-label="Price">
      <button class="x" aria-label="Remove">×</button>
    </div>`).join("");
}

function renderReceipt() {
  const on = S.items.filter(i => i.on && i.name.trim());
  const sub = on.reduce((a,i) => a + i.qty * i.price, 0);
  const tax = Math.max(sub, 0) * 0.08, tot = sub + tax;
  const name = $("#name").value || "Someone", shop = $("#shop").value;
  const seed = hash(name + S.period + range());
  const lines = on.map(i => `
    <div class="ln"><span>${esc(i.name)}</span><span class="d"></span><span>${money(i.qty * i.price)}</span></div>
    <div class="sub">${i.qty} x ${money(i.price)}</div>`).join("");
  let bars = "", s = seed;
  for (let k = 0; k < 46; k++) { s = (s * 1103515245 + 12345) >>> 0; bars += `<i style="width:${1 + (s >> 8) % 4}px"></i>`; }
  const st = $("#stamp").value;
  const r = $("#receipt");
  r.className = S.font.includes("VT") ? "f-vt" : S.font.includes("Caveat") ? "f-ca" : "";
  r.style.setProperty("--paper", S.paper);
  r.style.setProperty("--w", S.width + "px");
  r.style.setProperty("--rf", S.font + ", monospace");
  r.innerHTML = `
    <div class="r-shop">${esc(shop)}</div>
    <div class="r-c r-sm">Customer: ${esc(name)}<br>${S.period.toUpperCase()}LY BILL: ${range()}<br>Order #${String(seed % 99999).padStart(5,"0")}</div>
    <div class="dash"></div>
    ${lines || '<div class="r-c">Nothing happened. Suspicious.</div>'}
    <div class="dash"></div>
    <div class="ln"><span>Subtotal</span><span class="d"></span><span>${money(sub)}</span></div>
    <div class="ln"><span>Existential tax 8%</span><span class="d"></span><span>${money(tax)}</span></div>
    <div class="ln big"><span>${tot < 0 ? "YOU ARE OWED" : "TOTAL DUE"}</span><span class="d"></span><span>${money(Math.abs(tot))}</span></div>
    <div class="dash"></div>
    <div class="r-c">${esc($("#note").value)}</div>
    ${$("#barcode").checked ? `<div class="bars">${bars}</div>` : ""}
    <div class="r-c r-sm">Receipt of My Life, built by Shanmukhi<br>meet-shanmukhi.vercel.app</div>
    ${st !== "none" ? `<div class="stamp">${esc(st)}</div>` : ""}`;
}

function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("show"), 3200); }

function pick(group, attr, key) {
  $(group).addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    [...$(group).children].forEach(x => x.classList.toggle("on", x === b));
    S[key] = b.dataset[attr]; renderReceipt();
  });
}
pick("#papers", "v", "paper"); pick("#fonts", "v", "font"); pick("#widths", "v", "width");

$("#period").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  [...$("#period").children].forEach(x => x.classList.toggle("on", x === b));
  S.period = b.dataset.p;
  S.items.forEach(i => { if (i.base !== undefined) i.qty = i.base * MULT[S.period]; });
  renderItems(); renderReceipt();
});

$("#items").addEventListener("input", e => {
  const row = e.target.closest(".item"); if (!row) return;
  const it = S.items.find(i => i.id == row.dataset.id), k = e.target.dataset.k;
  it[k] = k === "on" ? e.target.checked : k === "name" ? e.target.value : parseFloat(e.target.value) || 0;
  renderReceipt();
});
$("#items").addEventListener("click", e => {
  if (!e.target.classList.contains("x")) return;
  S.items = S.items.filter(i => i.id != e.target.closest(".item").dataset.id);
  renderItems(); renderReceipt();
});
$("#add").addEventListener("submit", e => {
  e.preventDefault();
  S.items.push({ id: uid++, name: $("#n").value.trim(), qty: parseFloat($("#q").value) || 0, price: parseFloat($("#p").value) || 0, on: true });
  $("#n").value = ""; renderItems(); renderReceipt(); $("#n").focus();
});
["#name","#shop","#note","#cur","#stamp","#barcode"].forEach(s => $(s).addEventListener("input", renderReceipt));

async function snap() {
  if (!window.html2canvas) { toast("Image tool didn’t load. Check your connection."); return null; }
  await document.fonts.ready;
  const el = $("#capture"), sc = Math.min(3, 14000 / el.offsetHeight);
  const c = await html2canvas(el, { scale: sc, backgroundColor: "#FF4B2B", useCORS: true, scrollX: -window.scrollX, scrollY: -window.scrollY });
  return new Promise(r => c.toBlob(r, "image/png"));
}
function save(blob) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = "receipt-of-my-life-" + S.period + ".png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function summary() {
  const t = S.items.filter(i => i.on).reduce((a,i) => a + i.qty * i.price, 0) * 1.08;
  return `My ${S.period}ly life receipt came to ${money(Math.abs(t))}. Print yours:`;
}
const site = () => location.protocol.startsWith("http") ? location.href : "https://meet-shanmukhi.vercel.app";

async function share(kind) {
  const blob = await snap(); if (!blob) return;
  const file = new File([blob], "receipt.png", { type: "image/png" });
  const mobileShare = navigator.canShare && navigator.canShare({ files: [file] });
  if (kind === "dl") { save(blob); return toast("Receipt saved."); }
  if (mobileShare && (kind === "ig" || kind === "wa")) {
    try { await navigator.share({ files: [file], text: summary() + " " + site() }); return; } catch (_) { return; }
  }
  save(blob);
  if (kind === "wa") { window.open("https://wa.me/?text=" + encodeURIComponent(summary() + " " + site()), "_blank"); toast("Image saved. Attach it in WhatsApp."); }
  if (kind === "ig") toast("Image saved. Open Instagram and post it to your story or feed.");
  if (kind === "li") { window.open("https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(site()), "_blank"); toast("Image saved. Attach it to your LinkedIn post."); }
}
$("#dl").onclick = () => share("dl"); $("#wa").onclick = () => share("wa");
$("#ig").onclick = () => share("ig"); $("#li").onclick = () => share("li");

renderItems(); renderReceipt();
