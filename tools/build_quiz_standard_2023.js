const fs = require("fs");

const inputPath = "./quizPatenteB2023.json";
const outputPath = "./quiz_standard_2023.json";

function pad6(n) {
  return String(n).padStart(6, "0");
}

function normalizeImg(p) {
  if (!p || typeof p !== "string") return null;
  const t = p.trim();
  if (!t) return null;
  // "/img_sign/550.png" -> "img_sign/550.png"
  return t.startsWith("/") ? t.slice(1) : t;
}

try {
  const raw = fs.readFileSync(inputPath, "utf8");
  const data = JSON.parse(raw);

  const out = [];
  let counter = 0;

  for (const [categoria, subObj] of Object.entries(data)) {
    if (!subObj || typeof subObj !== "object") continue;

    for (const [sottocategoria, arr] of Object.entries(subObj)) {
      if (!Array.isArray(arr)) continue;

      for (const item of arr) {
        if (!item || typeof item !== "object") continue;
        if (typeof item.q !== "string") continue;      // testo
        if (typeof item.a !== "boolean") continue;     // true/false

        counter += 1;
        out.push({
          id: `2023-${pad6(counter)}`,
          domanda: item.q,
          corretta: item.a,
          img: normalizeImg(item.img),
        });
      }
    }
  }

  fs.writeFileSync(outputPath, JSON.stringify(out, null, 2), "utf8");

  const withImg = out.filter(x => x.img !== null).length;
  console.log("OK ✅ creato", outputPath);
  console.log("Totale domande:", out.length);
  console.log("Con immagine:", withImg);
  console.log("Esempio:", out[0]);
} catch (err) {
  console.error("Errore:", err.message || err);
  process.exit(1);
}
