// Leaderboards: reads data/stats.json (written by the server's Spawner Survival plugin) and ranks everyone.

const face = (p, s = 28) => `https://mc-heads.net/avatar/${p.uuid}/${s}`;
const body = p => `https://mc-heads.net/body/${p.uuid}/120`;
const nf = new Intl.NumberFormat("en-US");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function pretty(id) {
  return id.replace(/^minecraft:/, "").replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}
function ticks(t) {
  const m = Math.floor(t / 1200), h = Math.floor(m / 60), d = Math.floor(h / 24);
  if (d >= 1) return `${d}d ${h % 24}h`;
  if (h >= 1) return `${h}h ${m % 60}m`;
  return `${m}m`;
}
function cm(v) { return v >= 100000 ? `${(v / 100000).toFixed(v >= 1e7 ? 0 : 1)} km` : `${nf.format(Math.round(v / 100))} m`; }
function money(v) { return "$" + nf.format(Math.round(v)); }
const hearts = v => `${nf.format(Math.round(v / 20))} ♥`;

// Names, icons and formats for the vanilla "General" stats (anything not listed still shows, with a tidy name).
const GENERAL = {
  play_time: ["Time played", "⏱️", ticks], total_world_time: ["Time in the world", "🌍", ticks],
  time_since_death: ["Alive for", "💗", ticks], time_since_rest: ["Awake for", "🥱", ticks], sneak_time: ["Time sneaking", "🥷", ticks],
  deaths: ["Deaths", "💀"], mob_kills: ["Mob kills", "⚔️"], player_kills: ["Player kills", "🗡️"], jump: ["Jumps", "🦘"],
  damage_dealt: ["Damage dealt", "💥", hearts], damage_taken: ["Damage taken", "🩸", hearts], damage_blocked_by_shield: ["Blocked by shield", "🛡️", hearts],
  damage_absorbed: ["Damage absorbed", "✨", hearts], damage_resisted: ["Damage resisted", "🪨", hearts],
  damage_dealt_absorbed: ["Damage dealt (absorbed)", "💥", hearts], damage_dealt_resisted: ["Damage dealt (resisted)", "💥", hearts],
  walk_one_cm: ["Distance walked", "🚶", cm], sprint_one_cm: ["Distance sprinted", "🏃", cm], crouch_one_cm: ["Distance crouched", "🥷", cm],
  swim_one_cm: ["Distance swum", "🏊", cm], fly_one_cm: ["Distance flown", "🕊️", cm], aviate_one_cm: ["Elytra distance", "🪽", cm],
  fall_one_cm: ["Distance fallen", "⬇️", cm], climb_one_cm: ["Distance climbed", "🧗", cm], boat_one_cm: ["Boat distance", "🚣", cm],
  horse_one_cm: ["Horse distance", "🐎", cm], minecart_one_cm: ["Minecart distance", "🛒", cm], pig_one_cm: ["Pig distance", "🐖", cm],
  strider_one_cm: ["Strider distance", "🔥", cm], walk_on_water_one_cm: ["Walked on water", "🌊", cm], walk_under_water_one_cm: ["Walked under water", "🫧", cm],
  happy_ghast_one_cm: ["Happy Ghast distance", "👻", cm], nautilus_one_cm: ["Nautilus distance", "🐚", cm],
  fish_caught: ["Fish caught", "🎣"], animals_bred: ["Animals bred", "💞"], traded_with_villager: ["Villager trades", "🧑‍🌾"],
  talked_to_villager: ["Talked to villagers", "💬"], enchant_item: ["Items enchanted", "🔮"], sleep_in_bed: ["Nights slept", "🛏️"],
  eat_cake_slice: ["Cake slices eaten", "🍰"], open_chest: ["Chests opened", "📦"], open_enderchest: ["Ender Chests opened", "🟪"],
  open_barrel: ["Barrels opened", "🛢️"], open_shulker_box: ["Shulker Boxes opened", "🎁"], bell_ring: ["Bells rung", "🔔"],
  raid_win: ["Raids won", "🏆"], raid_trigger: ["Raids started", "🚩"], target_hit: ["Targets hit", "🎯"], drop: ["Items dropped", "🫳"],
  leave_game: ["Times quit", "🚪"], use_cauldron: ["Cauldron uses", "🫕"], fill_cauldron: ["Cauldrons filled", "🫕"],
  clean_armor: ["Armour cleaned", "🧽"], clean_banner: ["Banners cleaned", "🧽"], clean_shulker_box: ["Shulker Boxes cleaned", "🧽"],
  play_noteblock: ["Note Blocks played", "🎵"], tune_noteblock: ["Note Blocks tuned", "🎼"], play_record: ["Music discs played", "💿"],
  pot_flower: ["Plants potted", "🪴"], trigger_trapped_chest: ["Trapped chests triggered", "⚠️"], inspect_hopper: ["Hoppers searched", "🔍"],
  inspect_dropper: ["Droppers searched", "🔍"], inspect_dispenser: ["Dispensers searched", "🔍"], interact_with_crafting_table: ["Crafting Table uses", "🛠️"],
  interact_with_furnace: ["Furnace uses", "🔥"], interact_with_anvil: ["Anvil uses", "⚒️"], interact_with_smithing_table: ["Smithing Table uses", "⚒️"],
  interact_with_brewingstand: ["Brewing Stand uses", "⚗️"], interact_with_beacon: ["Beacon uses", "🔦"], interact_with_blast_furnace: ["Blast Furnace uses", "🔥"],
  interact_with_smoker: ["Smoker uses", "🍖"], interact_with_lectern: ["Lectern uses", "📖"], interact_with_campfire: ["Campfire uses", "🔥"],
  interact_with_cartography_table: ["Cartography Table uses", "🗺️"], interact_with_loom: ["Loom uses", "🧶"], interact_with_stonecutter: ["Stonecutter uses", "🪚"],
  interact_with_grindstone: ["Grindstone uses", "⚙️"],
};

const SS = [
  ["money", "Richest", "💰", money, "Current balance"],
  ["earned", "Most money earned", "📈", money, "All-time income"],
  ["machines", "Most machines", "⚙️", null, "Machines placed and running"],
  ["upgrades", "Most upgrades", "⬆️", null, "Upgrades bought for camps and Chunk Loaders"],
  ["bosses", "Boss slayer", "👹", null, "Bosses killed"],
  ["mythics", "Mythical weapons found", "🗡️", null, "Rare boss weapon drops"],
];

const PLAIN = { money: "Balance", earned: "Money earned", machines: "Machines", upgrades: "Upgrades bought", bosses: "Bosses killed", mythics: "Mythical weapons found" };

const TOTALS = [
  ["mined", "Blocks mined", "⛏️"], ["crafted", "Items crafted", "🛠️"], ["used", "Items used", "✋"], ["broken", "Tools broken", "💔"],
  ["picked_up", "Items picked up", "🫴"], ["dropped", "Items dropped", "🫳"], ["killed", "Mobs killed (all types)", "⚔️"], ["killed_by", "Killed by mobs", "☠️"],
];

const sumOf = (p, cat, test) => Object.entries((p.items || {})[cat] || {}).reduce((a, [k, v]) => a + (test(k) ? v : 0), 0);
const FUN_BLOCKS = [
  ["Diamond hunter", "💎", p => sumOf(p, "mined", k => k.endsWith("diamond_ore")), "Diamond ore mined"],
  ["Netherite digger", "🟫", p => sumOf(p, "mined", k => k === "ancient_debris"), "Ancient Debris mined"],
  ["Lumberjack", "🪓", p => sumOf(p, "mined", k => k.endsWith("_log") || k.endsWith("_stem")), "Logs chopped"],
  ["Stone breaker", "🪨", p => sumOf(p, "mined", k => /^(stone|cobblestone|deepslate|cobbled_deepslate|andesite|diorite|granite|tuff|netherrack)$/.test(k)), "Stone-type blocks mined"],
  ["Farmer", "🌾", p => sumOf(p, "mined", k => /^(wheat|carrots|potatoes|beetroots|melon|pumpkin|sugar_cane|nether_wart|cocoa)$/.test(k)), "Crops harvested"],
  ["Gold rush", "🪙", p => sumOf(p, "mined", k => k.endsWith("gold_ore")), "Gold ore mined"],
  ["Builder", "🧱", p => sumOf(p, "used", k => !/(sword|axe|pickaxe|shovel|hoe|bow|crossbow|trident|mace|shield|fishing_rod|flint_and_steel|shears|potion|bucket|ender_pearl|firework|bread|apple|steak|cooked|beef|porkchop|chicken|mutton|carrot|potato|cookie|stew|pie|melon_slice|berries|golden_apple|snowball|egg|bone_meal)$/.test(k)), "Blocks placed (approx.)"],
  ["Pearl thrower", "🟢", p => sumOf(p, "used", k => k === "ender_pearl"), "Ender Pearls thrown"],
  ["Hungry", "🍗", p => sumOf(p, "used", k => /(bread|apple|steak|cooked_|beef|porkchop|chicken|mutton|carrot|potato|cookie|stew|pie|melon_slice|berries|golden_carrot)$/.test(k)), "Food eaten"],
];
const FUN_MOBS = [
  ["Zombie slayer", "🧟", p => sumOf(p, "killed", k => /zombie|husk|drowned/.test(k)), "Zombies, Husks and Drowned"],
  ["Creeper defuser", "💣", p => sumOf(p, "killed", k => k === "creeper"), "Creepers killed"],
  ["Bone collector", "💀", p => sumOf(p, "killed", k => /skeleton|stray|bogged/.test(k)), "Skeletons killed"],
  ["Enderman hunter", "🟣", p => sumOf(p, "killed", k => k === "enderman"), "Endermen killed"],
  ["Spider squasher", "🕷️", p => sumOf(p, "killed", k => /spider/.test(k)), "Spiders killed"],
  ["Nether menace", "🔥", p => sumOf(p, "killed", k => /blaze|ghast|piglin|hoglin|wither_skeleton|magma_cube|zoglin/.test(k)), "Nether mobs killed"],
  ["Dragon slayer", "🐉", p => sumOf(p, "killed", k => k === "ender_dragon"), "Ender Dragons killed"],
  ["Wither killer", "🖤", p => sumOf(p, "killed", k => k === "wither"), "Withers killed"],
  ["Warden tamer", "👁️", p => sumOf(p, "killed", k => k === "warden"), "Wardens killed"],
  ["Most killed by Creepers", "💥", p => sumOf(p, "killed_by", k => k === "creeper"), "Times blown up"],
];

let DATA = { players: [] };
let TAB = "ss";
let QUERY = "";
const expanded = new Set();

function boardsFor(tab) {
  const P = DATA.players;
  const out = [];
  if (tab === "ss") {
    for (const [k, t, i, f, sub] of SS) out.push({ id: "ss_" + k, title: t, icon: i, sub, fmt: f, get: p => (p.ss || {})[k] || 0 });
  } else if (tab === "general") {
    const keys = new Set();
    P.forEach(p => Object.keys(p.custom || {}).forEach(k => keys.add(k)));
    const order = Object.keys(GENERAL);
    const sorted = [...keys].sort((a, b) => {
      const ia = order.indexOf(a), ib = order.indexOf(b);
      return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || a.localeCompare(b);
    });
    for (const k of sorted) {
      const g = GENERAL[k] || [pretty(k), "📊"];
      out.push({ id: "g_" + k, title: g[0], icon: g[1], fmt: g[2], get: p => (p.custom || {})[k] || 0 });
    }
  } else if (tab === "blocks") {
    for (const [k, t, i] of TOTALS.slice(0, 6)) out.push({ id: "t_" + k, title: t, icon: i, get: p => (p.totals || {})[k] || 0 });
    for (const [t, i, f, sub] of FUN_BLOCKS) out.push({ id: "fb_" + t, title: t, icon: i, sub, get: f });
  } else if (tab === "mobs") {
    for (const [k, t, i] of TOTALS.slice(6)) out.push({ id: "t_" + k, title: t, icon: i, get: p => (p.totals || {})[k] || 0 });
    for (const [t, i, f, sub] of FUN_MOBS) out.push({ id: "fm_" + t, title: t, icon: i, sub, get: f });
  }
  return out;
}

function rank(b) {
  return DATA.players.map(p => ({ p, v: b.get(p) })).filter(r => r.v > 0).sort((a, c) => c.v - a.v);
}

function renderBoards() {
  const box = document.getElementById("boards");
  box.innerHTML = "";
  const q = QUERY.trim().toLowerCase();
  for (const b of boardsFor(TAB)) {
    const rows = rank(b);
    if (!rows.length && TAB === "general") continue;   // nobody has done it yet
    const show = q ? rows.map((r, i) => ({ ...r, i })).filter(r => r.p.name.toLowerCase().includes(q))
                   : rows.map((r, i) => ({ ...r, i })).slice(0, expanded.has(b.id) ? rows.length : 10);
    if (q && !show.length) continue;
    const card = el("div", "board");
    card.innerHTML = `<div class="hd"><span class="i">${b.icon}</span><div><b>${esc(b.title)}</b>${b.sub ? `<small>${esc(b.sub)}</small>` : ""}</div></div>`;
    if (!rows.length) {
      card.append(el("div", "empty", "Nobody yet. Be the first!"));
    } else {
      const ol = el("ol");
      for (const r of show) {
        const li = el("li", null, `<span class="r">${r.i + 1}</span><img src="${face(r.p)}" alt="" loading="lazy"><span class="n">${esc(r.p.name)}</span><span class="v">${b.fmt ? b.fmt(r.v) : nf.format(r.v)}</span>`);
        li.onclick = () => openProfile(r.p);
        ol.append(li);
      }
      card.append(ol);
      if (!q && rows.length > 10) {
        const more = el("button", "more", expanded.has(b.id) ? "Show top 10" : `Show all ${rows.length}`);
        more.onclick = () => { expanded.has(b.id) ? expanded.delete(b.id) : expanded.add(b.id); renderBoards(); };
        card.append(more);
      }
    }
    box.append(card);
  }
  if (!box.children.length) box.append(el("p", "sub", DATA.players.length ? "No players match that name." : "No stats yet. They show up once people have played."));
}

function renderPodium() {
  const box = document.getElementById("podium");
  box.innerHTML = "";
  const picks = [
    ["Richest", p => (p.ss || {}).money || 0, money],
    ["Most played", p => (p.custom || {}).play_time || 0, ticks],
    ["Most mobs killed", p => (p.custom || {}).mob_kills || 0, null],
    ["Most blocks mined", p => (p.totals || {}).mined || 0, null],
  ];
  for (const [k, get, f] of picks) {
    const best = DATA.players.map(p => ({ p, v: get(p) })).filter(r => r.v > 0).sort((a, b) => b.v - a.v)[0];
    if (!best) continue;
    const c = el("div", "card", `<img src="${face(best.p, 54)}" alt=""><div><div class="k">👑 ${k}</div><div class="n">${esc(best.p.name)}</div><div class="v">${f ? f(best.v) : nf.format(best.v)}</div></div>`);
    c.onclick = () => openProfile(best.p);
    box.append(c);
  }
}

function renderTabs() {
  const tabs = [["ss", "💰 Spawner Survival"], ["general", "📊 General"], ["blocks", "⛏️ Blocks & items"], ["mobs", "⚔️ Mobs"]];
  const box = document.getElementById("tabs");
  box.innerHTML = "";
  for (const [id, label] of tabs) {
    const b = el("button", id === TAB ? "on" : "", label);
    b.onclick = () => { TAB = id; renderTabs(); renderBoards(); history.replaceState(null, "", "#" + id); };
    box.append(b);
  }
}

function openProfile(p) {
  const d = document.getElementById("profile");
  const kv = (pairs) => `<div class="kv">${pairs.map(([k, v]) => `<div><span>${esc(k)}</span><span>${v}</span></div>`).join("")}</div>`;
  const ss = p.ss || {};
  const general = Object.entries(p.custom || {}).sort((a, b) => {
    const o = Object.keys(GENERAL);
    const ia = o.indexOf(a[0]), ib = o.indexOf(b[0]);
    return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
  }).map(([k, v]) => { const g = GENERAL[k] || [pretty(k)]; return [g[0], g[2] ? g[2](v) : nf.format(v)]; });
  const items = (cat, label) => {
    const e = Object.entries((p.items || {})[cat] || {}).slice(0, 18);
    if (!e.length) return "";
    return `<h4>${label}</h4><div class="items">${e.map(([k, v]) => `<span class="chip">${esc(pretty(k))} <b>${nf.format(v)}</b></span>`).join("")}</div>`;
  };
  const seen = p.lastSeen ? new Date(p.lastSeen).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "?";
  d.innerHTML = `
    <div class="prof-hd"><img src="${body(p)}" alt=""><div><h3>${esc(p.name)}</h3><p class="updated">Last seen ${seen}</p></div>
      <button class="x" onclick="document.getElementById('profile').close()">Close ✕</button></div>
    <div class="prof-bd">
      <h4>Spawner Survival</h4>${kv(SS.map(([k, , , f]) => [PLAIN[k], f ? f(ss[k] || 0) : nf.format(ss[k] || 0)]))}
      <h4>Totals</h4>${kv(TOTALS.map(([k, t]) => [t, nf.format((p.totals || {})[k] || 0)]))}
      <h4>General</h4>${kv(general)}
      ${items("mined", "Most mined")}${items("crafted", "Most crafted")}${items("used", "Most used")}${items("killed", "Most killed")}${items("killed_by", "Killed by")}
    </div>`;
  d.showModal();
  d.scrollTop = 0;
}

async function load() {
  try {
    const r = await fetch(SITE.statsUrl + "?t=" + Date.now(), { cache: "no-store" });
    DATA = await r.json();
  } catch (e) { DATA = { players: [] }; }
  DATA.players = (DATA.players || []).filter(p => p && p.name);
  if (DATA.generated) document.getElementById("updated").textContent = "Updated " + new Date(DATA.generated).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) + ".";
  const want = location.hash.slice(1);
  if (["ss", "general", "blocks", "mobs"].includes(want)) TAB = want;
  renderTabs(); renderPodium(); renderBoards();
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("search").addEventListener("input", e => { QUERY = e.target.value; renderBoards(); });
  document.getElementById("profile").addEventListener("click", e => { if (e.target.id === "profile") e.target.close(); });
  load();
});
