export type MealKind = "heavy" | "side" | "snack" | "drink";

export const MEAL_KIND_DEFAULTS: Record<
  MealKind,
  { label: string; calories: number }
> = {
  heavy: { label: "Makanan berat", calories: 480 },
  side: { label: "Lauk / sayur", calories: 160 },
  snack: { label: "Camilan / gorengan", calories: 180 },
  drink: { label: "Minuman", calories: 130 },
};

export interface PlateComponent {
  id: string;
  label: string;
  calories: number;
}

export const PLATE_COMPONENTS: PlateComponent[] = [
  { id: "nasi", label: "Nasi putih", calories: 204 },
  { id: "nasi_uduk", label: "Nasi uduk / kuning", calories: 260 },
  { id: "mie", label: "Mie / bihun", calories: 340 },
  { id: "ayam", label: "Ayam goreng / bakar", calories: 230 },
  { id: "telur", label: "Telur dadar / ceplok", calories: 140 },
  { id: "ikan", label: "Ikan / lele", calories: 200 },
  { id: "tempe_tahu", label: "Tempe / tahu", calories: 75 },
  { id: "sayur", label: "Sayur / tumisan", calories: 100 },
  { id: "gorengan", label: "Gorengan / bakwan", calories: 140 },
  { id: "es_teh", label: "Es teh manis", calories: 120 },
  { id: "air", label: "Air mineral", calories: 0 },
];

const KEYWORD_RULES: Array<{ pattern: RegExp; calories: number; note: string }> = [
  { pattern: /nasi\s*padang|rendang/i, calories: 650, note: "Porsi nasi padang / rendang" },
  { pattern: /nasi\s*goreng|nasgor/i, calories: 520, note: "Rata-rata nasi goreng seporsi" },
  { pattern: /geprek|penyet|pecel\s*lele/i, calories: 530, note: "Nasi + lauk goreng & sambal" },
  { pattern: /nasi\s*(campur|rames|kuning|uduk|gila)/i, calories: 480, note: "Nasi campur standar" },
  { pattern: /indomie|mie\s*instan|sarimi/i, calories: 380, note: "1 bungkus mie instan" },
  { pattern: /mie\s*(ayam|yamin|bakmi|kwetiau)/i, calories: 450, note: "1 mangkuk mie" },
  { pattern: /bakso|soto|rawon|gulai|sop\s*daging/i, calories: 420, note: "Makanan berkuah 1 porsi" },
  { pattern: /bubur\s*ayam/i, calories: 350, note: "1 mangkuk bubur ayam" },
  { pattern: /gado|ketoprak|pecel|karedok/i, calories: 360, note: "Menu sayur bumbu kacang" },
  { pattern: /sate/i, calories: 350, note: "1 porsi sate" },
  { pattern: /martabak\s*manis|terang\s*bulan/i, calories: 260, note: "Per potong martabak manis" },
  { pattern: /roti\s*bakar|burger|pizza/i, calories: 420, note: "1 porsi roti/fast food" },
  { pattern: /seblak|batagor|siomay|cilok/i, calories: 320, note: "1 porsi jajanan" },
  { pattern: /gorengan|bakwan|tahu\s*isi|risol|pastel|pisang\s*goreng/i, calories: 140, note: "Per buah gorengan" },
  { pattern: /boba|milk\s*tea|thai\s*tea|matcha|coklat/i, calories: 280, note: "Minuman manis creamy" },
  { pattern: /kopi\s*susu|latte|cappuccino|es\s*kopi/i, calories: 180, note: "1 gelas kopi susu" },
  { pattern: /kopi\s*hitam|americano/i, calories: 30, note: "Kopi hitam minim gula" },
  { pattern: /es\s*teh\s*tawar|air\s*(putih|mineral)/i, calories: 0, note: "Bebas kalori" },
  { pattern: /es\s*teh|es\s*jeruk|sirup|soda|jus/i, calories: 120, note: "Minuman manis 1 gelas" },
  { pattern: /ayam/i, calories: 230, note: "Olahan daging ayam 1 potong" },
  { pattern: /telur/i, calories: 130, note: "Olahan telur 1 butir" },
  { pattern: /ikan|lele|nila|tongkol/i, calories: 200, note: "Olahan ikan 1 ekor/potong" },
  { pattern: /tahu|tempe/i, calories: 80, note: "Lauk tahu/tempe" },
  { pattern: /sayur|kangkung|bayam|capcay|sop/i, calories: 100, note: "1 porsi sayur" },
  { pattern: /buah|pisang|apel|pepaya|jeruk|semangka/i, calories: 85, note: "1 porsi buah segar" },
  { pattern: /nasi/i, calories: 220, note: "1 porsi nasi" },
];

export function estimateFoodCalories(
  name: string,
  mealKind: MealKind = "heavy"
): { calories: number; note: string } {
  const cleaned = name.trim();
  if (!cleaned) {
    const def = MEAL_KIND_DEFAULTS[mealKind];
    return { calories: def.calories, note: `Estimasi kategori ${def.label.toLowerCase()}` };
  }

  for (const rule of KEYWORD_RULES) {
    if (rule.pattern.test(cleaned)) {
      return { calories: rule.calories, note: rule.note };
    }
  }

  const fallback = MEAL_KIND_DEFAULTS[mealKind];
  return {
    calories: fallback.calories,
    note: `Estimasi otomatis (${fallback.label.toLowerCase()})`,
  };
}
