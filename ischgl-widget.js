// ⛷️ אישגל 2027 – ווידג׳ט ספירה לאחור לאפליקציית Scriptable
// מתאים לווידג׳ט קטן ובינוני. לחיצה על הווידג׳ט פותחת את אתר החופשה.

const DEP = new Date(Date.UTC(2027, 0, 19, 3, 20)); // המראה 19.1 05:20 שעון ישראל
const RET = new Date(Date.UTC(2027, 0, 24, 1, 35)); // נחיתה 24.1 03:35 שעון ישראל
const SITE = "https://ischgl2027.orenteam.com";

const now = new Date();
const size = config.widgetFamily || "medium";
const w = new ListWidget();
const g = new LinearGradient();
g.colors = [new Color("#1f6fe0"), new Color("#38b4ea")];
g.locations = [0, 1];
w.backgroundGradient = g;
w.url = SITE;
w.setPadding(14, 16, 14, 16);
w.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);

const white = Color.white();
const soft = new Color("#ffffff", 0.85);

function line(text, font, color) {
  const t = w.addText(text);
  t.font = font;
  t.textColor = color || white;
  t.centerAlignText();
  t.minimumScaleFactor = 0.6;
  return t;
}

line("⛷️ אישגל 2027", Font.boldRoundedSystemFont(size === "small" ? 15 : 17));
w.addSpacer();

if (now < DEP) {
  const ms = DEP - now;
  const days = Math.floor(ms / 864e5);
  const hours = Math.floor((ms % 864e5) / 36e5);
  if (size === "small") {
    line(String(days), Font.heavyRoundedSystemFont(52));
    line(days === 1 ? "יום עד ההמראה" : "ימים עד ההמראה", Font.semiboldRoundedSystemFont(13), soft);
  } else {
    const row = w.addStack();
    row.layoutHorizontally();
    row.addSpacer();
    for (const [n, l] of [[days, "ימים"], [hours, "שעות"]]) {
      const box = row.addStack();
      box.layoutVertically();
      box.backgroundColor = new Color("#ffffff", 0.92);
      box.cornerRadius = 14;
      box.setPadding(6, 16, 6, 16);
      const a = box.addText(String(n));
      a.font = Font.heavyRoundedSystemFont(34);
      a.textColor = new Color("#1f6fe0");
      a.centerAlignText();
      const b = box.addText(l);
      b.font = Font.semiboldRoundedSystemFont(12);
      b.textColor = new Color("#5b6b85");
      b.centerAlignText();
      row.addSpacer(10);
    }
    row.addSpacer();
    w.addSpacer(8);
    line("עד ההמראה · 19 בינואר 05:20", Font.semiboldRoundedSystemFont(13), soft);
  }
} else if (now < RET) {
  line("🎉", Font.systemFont(40));
  line("אנחנו באישגל!", Font.heavyRoundedSystemFont(size === "small" ? 18 : 24));
} else {
  line("🏠", Font.systemFont(40));
  line("ברוכים השבים!", Font.heavyRoundedSystemFont(size === "small" ? 18 : 24));
}

w.addSpacer();

if (config.runsInWidget) {
  Script.setWidget(w);
} else {
  await w.presentMedium();
}
Script.complete();
