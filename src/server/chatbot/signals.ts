import { normalizeQuestion } from "./normalize";

const ignoredWords = new Set([
  "a",
  "ban",
  "ben",
  "cai",
  "cho",
  "cua",
  "day",
  "duoc",
  "giup",
  "minh",
  "mot",
  "nay",
  "nhe",
  "oi",
  "sao",
  "shop",
  "thi",
  "toi",
  "tui",
  "voi",
]);

const conceptPatterns: ReadonlyArray<readonly [string, RegExp]> = [
  ["how", /\b(cach|huong dan|lam sao|nhu the nao|ra sao|sao)\b/],
  ["order", /\b(mua|dat hang|dat don|tao don|them vao gio|chot don|order)\b/],
  ["shipping", /\b(ship|giao hang|van chuyen|chuyen hang)\b/],
  ["payment", /\b(thanh toan|tra tien|tra sao|cod|chuyen khoan)\b/],
  ["custom", /\b(lam rieng|dat rieng|mau rieng|theo yeu cau|custom)\b/],
  ["cancel", /\b(huy|khong mua nua|dung don|bo don)\b/],
  ["duration", /\b(bao lau|may ngay|may hom|khi nao|thoi gian)\b/],
  ["fee", /\b(phi|nhieu tien|bao nhieu tien|ship nhieu)\b/],
  ["coverage", /\b(giao tinh|ship tinh|ve tinh|khu vuc|toan quoc)\b/],
  [
    "order-status",
    /\b(don sao roi|don dau|xem don|trang thai don|tien do don|tra cuu don)\b/,
  ],
  ["order-change", /\b(sua don|doi don|thay doi don)\b/],
  ["stock", /\b(con hang|con khong|het hang|het roi|restock)\b/],
  ["color", /\b(doi mau|mau khac|mau rieng)\b/],
  ["size", /\b(size|kich thuoc|so do)\b/],
  ["price", /\b(gia|nhieu tien|bao nhieu tien)\b/],
  ["returns", /\b(doi tra|tra hang|doi hang|tra lai|tra sao)\b/],
  ["contact", /\b(lien he|nhan shop|gap nhan vien)\b/],
  ["account", /\b(tai khoan|dang ky|dang nhap)\b/],
  ["error", /\b(bi loi|gap loi|khong duoc|hong)\b/],
  [
    "product-use",
    /\b(cong dung|dung de|de lam gi|dung lam gi|dung de lam gi|dung sao)\b/,
  ],
];

const exactDomainPhrases = new Set([
  "bao lau",
  "bi loi",
  "chat lieu",
  "con hang",
  "con khong",
  "dat sao",
  "don dau",
  "giao hang",
  "giao sao",
  "giat sao",
  "gia",
  "gia bao nhieu",
  "huy",
  "huy sao",
  "lam sao mua",
  "minh muon mua",
  "mua",
  "mua kieu gi",
  "mua o dau",
  "mua sao",
  "muon mua",
  "ship",
  "ship may ngay",
  "ship nhieu",
  "ship sao",
  "size rieng",
  "sua don",
  "thanh toan",
  "thanh toan kieu gi",
  "tra sao",
  "tra tien",
  "tui muon mua",
  "toi muon mua",
]);

export function hasShopDomainEvidence(value: string) {
  const normalized = normalizeQuestion(value);
  if (exactDomainPhrases.has(normalized.unaccented)) return true;
  if (
    /\b(shop|twinkle|instagram|cod|mua (hàng|sản phẩm|đồ|quà|mẫu)|đơn hàng|mã đơn|giỏ hàng|sản phẩm|đồ len|len|giao hàng|vận chuyển|thanh toán|chuyển khoản|tài khoản|đăng ký|đăng nhập|giá (sản phẩm|mẫu|đồ|bao nhiêu)|bao nhiêu tiền)\b/.test(
      normalized.normalized,
    )
  )
    return true;
  return /\b(dat hang|don hang|ma don|gio hang|san pham|do len|giao hang|van chuyen|thanh toan|chuyen khoan|tai khoan|dang ky|dang nhap)\b/.test(
    normalized.unaccented,
  );
}

function signalWeight(signal: string) {
  if (signal.startsWith("pair:")) return 3;
  if (signal.startsWith("concept:")) return 2;
  return 1;
}

export function extractSignals(value: string) {
  const normalized = normalizeQuestion(value).unaccented;
  const signals = new Set<string>();
  const concepts: string[] = [];

  for (const [concept, pattern] of conceptPatterns) {
    if (pattern.test(normalized)) {
      concepts.push(concept);
      signals.add(`concept:${concept}`);
    }
  }
  for (let left = 0; left < concepts.length; left += 1) {
    for (let right = left + 1; right < concepts.length; right += 1) {
      signals.add(`pair:${[concepts[left], concepts[right]].sort().join("+")}`);
    }
  }
  for (const word of normalized.split(" ").filter(Boolean)) {
    if (!ignoredWords.has(word) && word.length > 1) signals.add(`word:${word}`);
  }
  return signals;
}

export function signalCoverage(question: string, candidateTexts: string[]) {
  const questionSignals = extractSignals(question);
  if (!questionSignals.size) return 0;
  const candidateSignals = new Set(
    candidateTexts.flatMap((value) => [...extractSignals(value)]),
  );
  let totalWeight = 0;
  let matchedWeight = 0;
  for (const signal of questionSignals) {
    const weight = signalWeight(signal);
    totalWeight += weight;
    if (candidateSignals.has(signal)) matchedWeight += weight;
  }
  return totalWeight ? matchedWeight / totalWeight : 0;
}

export function isProductReferenceQuestion(question: string) {
  const value = normalizeQuestion(question).unaccented;
  const referencesCurrentProduct = /\b(cai|mon|do|san pham|mau) nay\b/.test(
    value,
  );
  const asksPurpose =
    /\b(lam gi|dung (de )?lam gi|dung de gi|cong dung|la gi)\b/.test(value);
  const implicitPurpose =
    /^(cong dung( san pham)?|dung (de )?lam gi|dung de gi|dung sao)$/.test(
      value,
    );
  return (referencesCurrentProduct && asksPurpose) || implicitPurpose;
}
