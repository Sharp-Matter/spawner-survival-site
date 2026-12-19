// Site settings: change these when the server moves.
const SITE = {
  name: "Spawner Survival",
  address: "sharpnetnetnet.net",            // what players type into Minecraft
  mapUrl: "http://map.sharpnetnetnet.net:8093", // BlueMap's web server
  statsUrl: "data/stats.json",               // copied from the server every 10 minutes by .github/workflows/pages.yml
};

function $(sel, root = document) { return root.querySelector(sel); }
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

function copyAddress(btn) {
  navigator.clipboard.writeText(SITE.address).then(() => {
    const old = btn.dataset.label || btn.textContent;
    btn.dataset.label = old;
    btn.textContent = "Copied!";
    btn.classList.add("copied");
    setTimeout(() => { btn.textContent = old; btn.classList.remove("copied"); }, 1600);
  });
}

// Live player count from a public status API (it pings the server for us, over HTTPS).
async function loadStatus() {
  const box = $("#status");
  if (!box) return;
  try {
    const r = await fetch("https://api.mcsrvstat.us/3/" + encodeURIComponent(SITE.address), { cache: "no-store" });
    const s = await r.json();
    if (s.online) {
      box.className = "status online";
      box.innerHTML = `<span class="dot"></span><b>${s.players.online}</b>&nbsp;/ ${s.players.max} playing now`;
      const list = $("#online-list");
      if (list && s.players.list) {
        list.innerHTML = "";
        for (const p of s.players.list) {
          const a = el("span", "chip", `<img src="https://mc-heads.net/avatar/${p.uuid || p.name}/20" alt="">${p.name}`);
          list.append(a);
        }
      }
    } else {
      box.className = "status offline";
      box.innerHTML = `<span class="dot"></span>Server offline`;
    }
  } catch (e) {
    box.className = "status";
    box.innerHTML = `<span class="dot"></span>Status unavailable`;
  }
}

function fillSiteBits() {
  document.querySelectorAll("[data-address]").forEach(e => e.textContent = SITE.address);
  document.querySelectorAll("[data-map]").forEach(e => e.href = SITE.mapUrl);
  document.querySelectorAll("[data-copy]").forEach(b => b.addEventListener("click", () => copyAddress(b)));
  const here = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll("nav a").forEach(a => { if (a.getAttribute("href") === here) a.classList.add("here"); });
}

document.addEventListener("DOMContentLoaded", () => { fillSiteBits(); loadStatus(); });
