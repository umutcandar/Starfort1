import { GEAR, GEAR_SLOTS, canAfford, equippedGear, gearBonuses, gearUpgradeCost } from "./game.mjs";

const FILTERS = { all: "Tümü", gear: "Ekipman", material: "Malzeme" };
const number = new Intl.NumberFormat("tr-TR");

export function gearArt(id) {
  return `./assets/item-${id}.webp`;
}

function itemArt(id) {
  return `<img src="${gearArt(id)}" alt="" width="64" height="64">`;
}

function itemName(item) {
  return item.level > 0 ? `${item.name} +${item.level}` : item.name;
}

function itemDetails(state, item) {
  if (!item) return '<p class="armory-empty">Bu bölümde eşya yok.</p>';

  const { id, slot, quantity, description } = item;
  const isGear = Boolean(slot);
  const stats = isGear ? gearBonuses(state, id) : null;
  const equipped = isGear && equippedGear(state)[slot] === id;
  const cost = isGear && gearUpgradeCost(state, id);
  const inBattle = state.battle?.status === "active";

  return `<section class="armory-detail" aria-labelledby="armory-item-title">
    <header class="armory-item-header">
      <div class="armory-item-art">${itemArt(id)}</div>
      <div>
        <span class="armory-item-type">${isGear ? GEAR_SLOTS[slot] : "Geliştirme malzemesi"}</span>
        <h3 id="armory-item-title">${itemName(item)}</h3>
        ${equipped ? '<span class="armory-equipped">Kuşanıldı</span>' : ""}
        ${isGear ? "" : `<span class="armory-equipped">Çantada ${number.format(quantity)}</span>`}
      </div>
    </header>
    <p>${description}</p>
    ${isGear ? `<dl class="armory-stats">
      <div><dt>Saldırı</dt><dd>+${stats.attack}</dd></div>
      <div><dt>Can</dt><dd>+${stats.hp}</dd></div>
    </dl>
    <div class="armory-actions">
      ${equipped ? "" : `<button type="button" data-action="equip" data-id="${id}" ${inBattle ? "disabled" : ""}>Kuşan</button>`}
      ${cost ? `<button type="button" data-action="upgrade-gear" data-id="${id}" ${inBattle || !canAfford(state, cost) ? "disabled" : ""}>
        Güçlendir <small>${number.format(cost.gold)} bakır · ${number.format(cost.rivets)} perçin</small>
      </button>` : '<p class="armory-item-type">En yüksek seviye</p>'}
    </div>` : ""}
  </section>`;
}

export function renderArmory(state, selectedItem = "", filter = "all") {
  const activeFilter = Object.hasOwn(FILTERS, filter) ? filter : "all";
  const gear = state.gear.owned.filter((id) => Object.hasOwn(GEAR, id)).map((id) => ({
    id,
    ...GEAR[id],
    level: state.gear.upgrades[id] ?? 0,
  }));
  const materials = state.rivets > 0 ? [{
    id: "rivets",
    name: "Perçin",
    quantity: state.rivets,
    description: "Ekipmanını bakırla birlikte güçlendirmek için kullanılır.",
  }] : [];
  const items = { all: [...gear, ...materials], gear, material: materials }[activeFilter];
  const selected = items.find((item) => item.id === selectedItem) ?? items[0];

  return `<section class="armory" aria-labelledby="armory-title">
    <header class="armory-header"><h2 id="armory-title">Çanta</h2></header>
    <div class="armory-filters" role="group" aria-label="Çanta filtresi">
      ${Object.entries(FILTERS).map(([id, label]) => `<button type="button" data-action="filter-bag" data-id="${id}" aria-pressed="${id === activeFilter}">${label}</button>`).join("")}
    </div>
    ${items.length ? `<div class="armory-items" role="group" aria-label="Çantadaki eşyalar">
      ${items.map((item) => `<button type="button" class="armory-item" data-action="select-item" data-id="${item.id}" data-item-slot="${item.slot ?? "material"}"
        aria-pressed="${selected?.id === item.id}" aria-label="${itemName(item)}${item.quantity ? `, adet ${number.format(item.quantity)}` : ""}" title="${itemName(item)}">
        ${itemArt(item.id)}
        ${item.quantity ? `<span class="armory-quantity" aria-hidden="true">${number.format(item.quantity)}</span>` : ""}
      </button>`).join("")}
    </div>` : ""}
    ${itemDetails(state, selected)}
  </section>`;
}
