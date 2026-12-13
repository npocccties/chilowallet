// Moodle のバッジの JSON を、4.5 までの形と 5.2 以降の形のどちらでも読めるようにする部品。
//
// 5.2 以降で変わること（test-server/fixtures/moodle53/README.md）：
// - バッジの ID：`<LMS>/badges/badge_json.php?id=N` → `<LMS>/badges/json/badge.php?id=N&obversion=v2p0`
//   （旧い形の URL は、5.2 以降では発行者の JSON に転送される）
// - 関連づけ：`alignments` → `alignment`
// - 画像：オブジェクト（`image.id`）やデータ URI のほかに、画像の URL の文字列になる
//
// ウォレットの DB には、取り込んだときの形のバッジの ID が残っている。
// そのため、バッジは URL の文字列ではなく、LMS の場所とバッジの番号で照合する（ポータルの moodle_badge_key と同じ考え方）。

import { Alignment } from "@/types/BadgeInfo";

const OLD_BADGE_PATH = "/badges/badge_json.php";
const NEW_BADGE_PATH = "/badges/json/badge.php";

export type MoodleBadgeKey = {
  /** LMS の場所（`/badges/` より前。サブディレクトリに置いた Moodle では、そのパスを含む） */
  base: string;
  /** バッジの番号 */
  id: number;
};

/** バッジの ID（URL）から、LMS の場所とバッジの番号を取り出す。Moodle のバッジの ID でなければ null */
export const parseMoodleBadgeClassId = (badgeClassId: string | null | undefined): MoodleBadgeKey | null => {
  if (!badgeClassId) return null;
  let url: URL;
  try {
    url = new URL(badgeClassId);
  } catch {
    return null;
  }
  const path = url.pathname;
  let basePath: string;
  if (path.endsWith(OLD_BADGE_PATH)) {
    basePath = path.slice(0, -OLD_BADGE_PATH.length);
  } else if (path.endsWith(NEW_BADGE_PATH)) {
    basePath = path.slice(0, -NEW_BADGE_PATH.length);
  } else {
    return null;
  }
  const idParam = url.searchParams.get("id");
  if (!idParam || !/^\d+$/.test(idParam)) return null;
  return { base: `${url.origin}${basePath}`, id: Number(idParam) };
};

/** LMS の URL を、照合に使う形にそろえる（末尾の / を除く） */
const normalizeBase = (lmsUrl: string): string => {
  try {
    const url = new URL(lmsUrl);
    return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
  } catch {
    return lmsUrl.replace(/\/+$/, "");
  }
};

/** 2 つのバッジの ID が、同じ LMS の同じバッジを指しているか（ID の形と obversion は問わない） */
export const isSameMoodleBadge = (a: string | null | undefined, b: string | null | undefined): boolean => {
  if (a && b && a === b) return true;
  const ka = parseMoodleBadgeClassId(a);
  const kb = parseMoodleBadgeClassId(b);
  if (!ka || !kb) return false;
  return ka.id === kb.id && normalizeBase(ka.base) === normalizeBase(kb.base);
};

/** バッジの ID が、指定した LMS のバッジの番号を指しているか */
export const isMoodleBadgeOf = (badgeClassId: string | null | undefined, lmsUrl: string, id: number): boolean => {
  const key = parseMoodleBadgeClassId(badgeClassId);
  if (!key) return false;
  return key.id === id && normalizeBase(key.base) === normalizeBase(lmsUrl);
};

/**
 * DB を探すときの、同じバッジを指す ID の候補（取り込んだときの形のまま残っているため）。
 * Moodle のバッジの ID でなければ、渡された ID だけを返す。
 */
export const moodleBadgeClassIdCandidates = (badgeClassId: string): string[] => {
  const key = parseMoodleBadgeClassId(badgeClassId);
  if (!key) return [badgeClassId];
  const candidates = [
    badgeClassId,
    `${key.base}${OLD_BADGE_PATH}?id=${key.id}`,
    `${key.base}${NEW_BADGE_PATH}?id=${key.id}&obversion=v2p0`,
    `${key.base}${NEW_BADGE_PATH}?id=${key.id}`,
  ];
  return [...new Set(candidates)];
};

/** 旧い形のバッジの ID なら、5.2 以降でバッジの JSON を返す URL。旧い形でなければ null */
export const newFormBadgeJsonUrl = (badgeClassId: string): string | null => {
  const key = parseMoodleBadgeClassId(badgeClassId);
  if (!key) return null;
  if (!new URL(badgeClassId).pathname.endsWith(OLD_BADGE_PATH)) return null;
  return `${key.base}${NEW_BADGE_PATH}?id=${key.id}`;
};

/** バッジの JSON の関連づけ（4.5 までは `alignments`、5.2 以降は `alignment`）。どちらもなければ空 */
export const getAlignments = (badgeJson: unknown): Alignment[] => {
  if (!badgeJson || typeof badgeJson !== "object") return [];
  const json = badgeJson as { alignment?: unknown; alignments?: unknown };
  const list = Array.isArray(json.alignment) ? json.alignment : Array.isArray(json.alignments) ? json.alignments : [];
  return list.filter(
    (item): item is Alignment =>
      !!item && typeof item === "object" && typeof (item as Alignment).targetUrl === "string",
  );
};

/** バッジの JSON の画像の URL（オブジェクトなら `image.id`、文字列ならそのまま）。なければ空文字 */
export const getBadgeImageUrl = (badgeJson: unknown): string => {
  if (!badgeJson || typeof badgeJson !== "object") return "";
  const image = (badgeJson as { image?: unknown }).image;
  if (typeof image === "string") return image;
  if (image && typeof image === "object" && typeof (image as { id?: unknown }).id === "string") {
    return (image as { id: string }).id;
  }
  return "";
};
