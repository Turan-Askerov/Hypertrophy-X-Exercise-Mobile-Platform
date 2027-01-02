import assert from "node:assert/strict";

import {
  APP_THEME_IDS,
  APP_THEME_LABELS,
  APP_THEME_OPTIONS,
  CYBORG_THEME,
  DARK_THEME,
  DEFAULT_APP_THEME_ID,
  buildSubScreenColors,
  getAppThemeTokens,
  isAppThemeSelectable,
  resolveSelectableAppThemeId,
} from "../src/lib/app-theme.ts";

// 1. Varsayılan tema 'cyborg' olmalı ve 'Sistem' kaldırılmış olmalı
assert.equal(DEFAULT_APP_THEME_ID, "cyborg");
assert.deepEqual(APP_THEME_IDS, ["cyborg", "dark", "light"]);
assert.deepEqual(
  APP_THEME_OPTIONS.map((o) => o.id),
  ["cyborg", "dark", "light"]
);
assert.equal(
  APP_THEME_OPTIONS.some((o) => o.title.toLowerCase().includes("sistem")),
  false
);

// 2. Seçenek meta bilgileri: Cyborg & Koyu seçilebilir, Açık "Yakında Gelecek" ve kilitli
const cyborgOpt = APP_THEME_OPTIONS.find((o) => o.id === "cyborg")!;
const darkOpt = APP_THEME_OPTIONS.find((o) => o.id === "dark")!;
const lightOpt = APP_THEME_OPTIONS.find((o) => o.id === "light")!;

assert.equal(cyborgOpt.selectable, true);
assert.equal(cyborgOpt.comingSoon, false);
assert.equal(APP_THEME_LABELS.cyborg, "Cyborg");

assert.equal(darkOpt.selectable, true);
assert.equal(darkOpt.comingSoon, false);
assert.equal(APP_THEME_LABELS.dark, "Koyu");

assert.equal(lightOpt.selectable, false);
assert.equal(lightOpt.comingSoon, true);
assert.equal(lightOpt.badge, "Yakında Gelecek");
assert.equal(APP_THEME_LABELS.light, "Açık");

// 3. isAppThemeSelectable & resolveSelectableAppThemeId güvenliği
assert.equal(isAppThemeSelectable("cyborg"), true);
assert.equal(isAppThemeSelectable("dark"), true);
assert.equal(isAppThemeSelectable("light"), false);
assert.equal(isAppThemeSelectable("Sistem"), false);

assert.equal(resolveSelectableAppThemeId("cyborg"), "cyborg");
assert.equal(resolveSelectableAppThemeId("Cyborg"), "cyborg");
assert.equal(resolveSelectableAppThemeId("dark"), "dark");
assert.equal(resolveSelectableAppThemeId("Koyu"), "dark");
assert.equal(resolveSelectableAppThemeId("light"), "cyborg");
assert.equal(resolveSelectableAppThemeId("Açık"), "cyborg");
assert.equal(resolveSelectableAppThemeId("Sistem"), "cyborg");
assert.equal(resolveSelectableAppThemeId(null), "cyborg");
assert.equal(resolveSelectableAppThemeId(undefined), "cyborg");

// 4. Cyborg ve Koyu token şeması: örnek fitness app obsidyen/grafit yüzeyler + korunan marka vurgusu
assert.deepEqual(Object.keys(CYBORG_THEME).sort(), Object.keys(DARK_THEME).sort());
assert.equal(CYBORG_THEME.background, "#080B14");
assert.equal(CYBORG_THEME.surface, "#101524");
assert.equal(CYBORG_THEME.primaryLight, "#C084FC");

assert.equal(DARK_THEME.background, "#07080C");
assert.equal(DARK_THEME.surface, "#121318");
assert.equal(DARK_THEME.itemBg, "#17181F");
assert.equal(DARK_THEME.primary, "#8B5CF6");
assert.equal(DARK_THEME.primaryLight, "#A78BFA");
assert.equal(DARK_THEME.handleGlowOpacity, 0);

// 5. buildSubScreenColors Cyborg vs Koyu yüzey ve parlama ayrımı
const cyborgScreen = buildSubScreenColors(CYBORG_THEME);
const darkScreen = buildSubScreenColors(DARK_THEME);
assert.equal(cyborgScreen.isCyborg, true);
assert.equal(cyborgScreen.background, "#080B14");
assert.equal(cyborgScreen.cardBg, "#101524");
assert.equal(cyborgScreen.itemBg, "#121829");

assert.equal(darkScreen.isCyborg, false);
assert.equal(darkScreen.background, "#07080C");
assert.equal(darkScreen.cardBg, "#121318");
assert.equal(darkScreen.itemBg, "#17181F");
assert.equal(darkScreen.purpleGlow, "#000000");

assert.equal(getAppThemeTokens("dark").id, "dark");
assert.equal(getAppThemeTokens("light").id, "cyborg");

console.log("app-theme testleri geçti ✅");
