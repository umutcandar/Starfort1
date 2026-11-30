export const OBJECTIVES = [
  {
    id: "sluice",
    label: "Oymalı Konağı 2. seviyeye çıkar",
    completed: (state) => state.buildings.keep >= 2,
    reward: { gold: 55, wood: 35, rivets: 1 },
  },
  {
    id: "crew",
    label: "En az 3 nöbetçiyi ön hatta hazırla",
    completed: (state) => state.troops >= 3,
    reward: { gold: 45, wood: 30, rivets: 1 },
  },
  {
    id: "waterway",
    label: "Devrik Köprü seferini tamamla",
    completed: (state) => state.cleared.includes("ashwood"),
    reward: { gold: 80, wood: 45, rivets: 2 },
  },
];

export function claimObjective(state, id) {
  const objective = OBJECTIVES.find((entry) => entry.id === id);
  const claimed = state.claimedObjectives ?? [];
  if (!objective || claimed.includes(id) || !objective.completed(state)) return state;
  const { gold, wood, rivets } = objective.reward;
  return {
    ...state,
    gold: state.gold + gold,
    wood: state.wood + wood,
    rivets: state.rivets + rivets,
    claimedObjectives: [...claimed, id],
    notice: "Yerleşim ödülü alındı.",
  };
}
