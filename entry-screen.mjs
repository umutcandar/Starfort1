// Starfort's original entry screen. This is a local profile, not an online account.
const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);

export function renderEntryScreen({ profileName = "", heroName = "", level = 1, hasSave = false } = {}) {
  const name = escapeHtml(profileName || (hasSave ? heroName : ""));
  const savedHero = escapeHtml(heroName || profileName || "Komutan");
  return `
    <main class="sf-entry" aria-labelledby="sf-brand">
      <div class="sf-entry-art" aria-hidden="true"></div>
      <div class="sf-entry-shade" aria-hidden="true"></div>
      <div class="sf-entry-frame" aria-hidden="true"></div>
      <header class="sf-entry-top">
        <span class="sf-entry-edition"><i></i> STARFORT / KRALLIKLAR ÇAĞI</span>
        <span class="sf-entry-mode">YEREL PROFİL</span>
      </header>
      <section class="sf-entry-world">
        <img class="sf-entry-emblem" src="./assets/emblem.svg" alt="" width="90" height="90">
        <div class="sf-entry-wordmark" id="sf-brand">STARFORT</div>
        <div class="sf-entry-ornament" aria-hidden="true"><span></span>◆<span></span></div>
        <p class="sf-entry-motto">Krallığın kaderi senin ellerinde.</p>
        <p class="sf-entry-lore">Kaleni yükselt. Ordunu topla. Kendi efsaneni yaz.</p>
      </section>
      <section class="sf-entry-panel" aria-labelledby="sf-entry-heading">
        <div class="sf-entry-panel-kicker"><span></span> KOMUTANIN KAPISI</div>
        <h1 id="sf-entry-heading">${hasSave ? "Tekrar hoş geldin" : "Krallığa adım at"}</h1>
        <p class="sf-entry-description">${hasSave ? "Krallığın seni bekliyor." : "Komutan adını belirle ve maceranı başlat."}</p>
        ${hasSave ? `<div class="sf-entry-save"><span class="sf-entry-seal" aria-hidden="true">◆</span><div><strong>${savedHero}</strong><small>Seviye ${Math.max(1, Math.floor(Number(level) || 1))} · Kayıtlı ilerleme</small></div></div>` : ""}
        <form id="login-form" class="sf-entry-form">
          <label for="login-name-input">Komutan adı</label>
          <input id="login-name-input" name="commander" type="text" maxlength="18" value="${name}" placeholder="Komutan adını yaz" autocomplete="nickname" required spellcheck="false"${hasSave ? " readonly" : ""}>
          <button type="submit" class="sf-entry-primary"><span>${hasSave ? "Krallığıma dön" : "Maceraya başla"}</span><span aria-hidden="true">›</span></button>
        </form>
        <p class="sf-entry-note">İlerlemen bu cihazda saklanır. Çevrimiçi hesap bağlantısı henüz etkin değil.</p>
      </section>
      <footer class="sf-entry-footer"><span>İNŞA ET <b>·</b> FETHET <b>·</b> HÜKMET</span><span>STARFORT</span></footer>
    </main>`;
}
