// Original vector symbols. Static paths only; no external image or emoji dependency.
const motifs = {
 k_slash: ["#edcf8c", '<path d="m9 25 14-15 5-2-2 5-14 15m-5-7 8 8m-4-4-5 5"/><path d="m5 15 8-8m2 16 13-13" opacity=".45"/>'],
 k_bash: ["#edcf8c", '<path d="M16 4 27 8v9c0 7-5 11-11 15C10 28 5 24 5 17V8z"/><path d="M16 8v19M9 15h14m-8-3 3 3-3 3"/>'],
 k_whirl: ["#efae69", '<path d="M29 10C21 1 5 6 5 16s15 14 22 5c5-7-6-12-12-6"/><path d="M4 24c7 7 22 6 26-3M14 13l5 2-4 4"/>'],
 k_aegis: ["#edcf8c", '<path d="M16 3 27 9v10l-11 11L5 19V9z"/><path d="m16 8 3 6 6 2-6 3-3 7-3-7-6-3 6-2z"/>'],
 k_ulti: ["#ffb56b", '<path d="m6 5 4 11 3-5 3 5 3-12 4 12 4-5 1 9-12 10L4 20z"/><path d="M11 22 16 15l5 7-5 5z"/>'],
 m_bolt: ["#8ec7f1", '<path d="m18 3-12 15h10l-2 12 13-17H17z"/>'],
 m_lance: ["#b6dff4", '<path d="m16 3 9 13-9 13-9-13zM16 3v26M7 16h18"/><path d="m5 5 4 4m18 18-4-4M27 5l-4 4M5 27l4-4"/>'],
 m_storm: ["#8ec7f1", '<path d="M7 18a9 9 0 1 1 17-6c6 0 8 8 2 10H9"/><path d="m17 17-6 8h6l-2 6 9-10h-7"/>'],
 m_heal: ["#a1d8b7", '<path d="M16 28C3 20 2 10 10 8c3-1 5 1 6 3 1-2 3-4 6-3 8 2 7 12-6 20z"/><path d="M16 13v10m-5-5h10"/>'],
 m_ulti: ["#9dbaf7", '<path d="m19 3-14 17h10l-3 11 15-18H17z"/><path d="m4 4 4 7m21-7-5 6M4 30l3-4m22 4-3-5"/>'],
 a_shot: ["#a9d4b5", '<path d="M8 3c18 5 18 21 0 26l4-13zM4 16h25m-6-5 6 5-6 5"/>'],
 a_snipe: ["#a9d4b5", '<circle cx="16" cy="16" r="11"/><circle cx="16" cy="16" r="5"/><path d="M16 1v7m0 16v7M1 16h7m16 0h7"/>'],
 a_rain: ["#a9d4b5", '<path d="m7 3 3 20m-5-4 5 6 3-7M16 2v26m-4-5 4 6 4-6M25 3l-3 20m-3-5 3 7 5-6"/>'],
 a_focus: ["#a9d4b5", '<path d="M2 16s6-9 14-9 14 9 14 9-6 9-14 9S2 16 2 16z"/><circle cx="16" cy="16" r="5"/><path d="M16 2v3m0 22v3"/>'],
 a_ulti: ["#d3e7b6", '<path d="m16 2 3 10 10 4-10 3-3 11-3-11-10-3 10-4z"/><path d="m4 4 5 5m23 23-9-9m5-19-5 5M4 28l5-5"/>'],
};
export function skillIcon(id) {
  const [color, body] = Object.hasOwn(motifs,id) ? motifs[id] : ["#c8b17a", '<path d="m16 4 12 12-12 12L4 16z"/>'];
  return `<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}
