import test from "node:test";
import assert from "node:assert/strict";
import { renderEntryScreen } from "../entry-screen.mjs";
import { readFileSync } from "node:fs";
test("new player has an accessible local profile form", () => {
  const html = renderEntryScreen();
  assert.match(html, /label for="login-name-input"/);
  assert.match(html, /id="login-form"/);
  assert.match(html, /Maceraya başla/);
  assert.match(html, /maxlength="18"/);
  assert.doesNotMatch(html, /readonly|Kayıtlı ilerleme/);
});
test("returning commander sees saved hero and continuation", () => {
  const html = renderEntryScreen({hasSave:true,heroName:"Sarvenik",level:12});
  assert.match(html, /Sarvenik/);
  assert.match(html, /Seviye 12/);
  assert.match(html, /Krallığıma dön/);
  assert.match(html, /readonly/);
});
test("profile text is escaped and online account is not implied", () => {
  const html = renderEntryScreen({profileName:'"><script>alert(1)</script>'});
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&quot;&gt;&lt;script&gt;/);
  assert.match(html, /Çevrimiçi hesap bağlantısı henüz etkin değil/);
});
test("entry integration and offline assets exist in shell", () => {
  const app = readFileSync(new URL("../app.mjs",import.meta.url),"utf8");
  const sw = readFileSync(new URL("../sw.js",import.meta.url),"utf8");
  const index = readFileSync(new URL("../index.html",import.meta.url),"utf8");
  assert.match(app,/if \(entryPending\)/);
  assert.match(app,/entryPending = false/);
  assert.match(index,/entry-screen\.css/);
  assert.match(sw,/entry-screen\.mjs/);
  assert.match(sw,/city-citadel\.jpg/);
});
