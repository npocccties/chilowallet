
import assertion45 from "@/test-server/fixtures/moodle45/assertion.json";
import badge45 from "@/test-server/fixtures/moodle45/badge.json";
import badgeDeleted45 from "@/test-server/fixtures/moodle45/badge_deleted.json";
import badgeWithoutAlignments45 from "@/test-server/fixtures/moodle45/badge_without_alignments.json";
import assertionNew53 from "@/test-server/fixtures/moodle53/assertion_new.json";
import assertionUpgraded53 from "@/test-server/fixtures/moodle53/assertion_upgraded.json";
import badgeDeleted53 from "@/test-server/fixtures/moodle53/badge_deleted.json";
import badgeNew53 from "@/test-server/fixtures/moodle53/badge_new.json";
import badgeUpgraded53 from "@/test-server/fixtures/moodle53/badge_upgraded.json";

import {
  getAlignments,
  getBadgeImageUrl,
  isMoodleBadgeOf,
  moodleBadgeClassIdCandidates,
  newFormBadgeJsonUrl,
  parseMoodleBadgeClassId,
} from "./moodleBadge";

const OLD_45 = "https://lms45.example.org/badges/badge_json.php?id=2";
const OLD_53 = "https://lms53.example.org/badges/badge_json.php?id=2";
const NEW_53 = "https://lms53.example.org/badges/json/badge.php?id=2&obversion=v2p0";

describe("parseMoodleBadgeClassId", () => {
  test("4.5 の形と 5.2 以降の形から、LMS の場所とバッジの番号を取り出す", () => {
    expect(parseMoodleBadgeClassId(badge45.id)).toEqual({ base: "https://lms45.example.org", id: 2 });
    expect(parseMoodleBadgeClassId(badgeUpgraded53.id)).toEqual({ base: "https://lms53.example.org", id: 2 });
    expect(parseMoodleBadgeClassId(badgeNew53.id)).toEqual({ base: "https://lms53.example.org", id: 20 });
  });

  test("obversion の有無と並び順を問わない", () => {
    expect(parseMoodleBadgeClassId("https://lms53.example.org/badges/json/badge.php?id=2")).toEqual({
      base: "https://lms53.example.org",
      id: 2,
    });
    expect(parseMoodleBadgeClassId("https://lms53.example.org/badges/json/badge.php?obversion=v2p0&id=2")).toEqual({
      base: "https://lms53.example.org",
      id: 2,
    });
  });

  test("サブディレクトリに置いた Moodle では、そのパスを LMS の場所に含める", () => {
    expect(parseMoodleBadgeClassId("https://example.org/moodle/badges/json/badge.php?id=7")).toEqual({
      base: "https://example.org/moodle",
      id: 7,
    });
  });

  test("Moodle のバッジの ID でないものは null", () => {
    expect(parseMoodleBadgeClassId(undefined)).toBeNull();
    expect(parseMoodleBadgeClassId("")).toBeNull();
    expect(parseMoodleBadgeClassId("not a url")).toBeNull();
    expect(parseMoodleBadgeClassId("https://lms53.example.org/badges/json/issuer.php?id=2")).toBeNull();
    expect(parseMoodleBadgeClassId("https://lms53.example.org/badges/json/badge.php")).toBeNull();
    expect(parseMoodleBadgeClassId("https://lms53.example.org/badges/json/badge.php?id=abc")).toBeNull();
  });
});

describe("isMoodleBadgeOf", () => {
  test("旧い形と新しい形のどちらの ID でも、同じ LMS の同じ番号なら一致する", () => {
    expect(isMoodleBadgeOf(OLD_53, "https://lms53.example.org", 2)).toBe(true);
    expect(isMoodleBadgeOf("https://lms53.example.org/badges/json/badge.php?id=2", "https://lms53.example.org", 2)).toBe(
      true,
    );
  });

  test("LMS が違う、番号が違う、ID がないときは一致しない", () => {
    expect(isMoodleBadgeOf(OLD_45, "https://lms53.example.org", 2)).toBe(false);
    expect(isMoodleBadgeOf(badgeNew53.id, "https://lms53.example.org", 2)).toBe(false);
    expect(isMoodleBadgeOf(undefined, "https://lms53.example.org", 2)).toBe(false);
  });

  test("LMS の URL とバッジの番号で照合する（LMS の URL の末尾の / は問わない）", () => {
    expect(isMoodleBadgeOf(OLD_53, "https://lms53.example.org", 2)).toBe(true);
    expect(isMoodleBadgeOf(NEW_53, "https://lms53.example.org/", 2)).toBe(true);
    expect(isMoodleBadgeOf(NEW_53, "https://lms53.example.org", 20)).toBe(false);
    expect(isMoodleBadgeOf(NEW_53, "https://lms45.example.org", 2)).toBe(false);
    expect(isMoodleBadgeOf("https://example.org/moodle/badges/badge_json.php?id=7", "https://example.org/moodle", 7)).toBe(
      true,
    );
  });
});

describe("moodleBadgeClassIdCandidates", () => {
  test("同じバッジを指す、旧い形と新しい形の ID をまとめて返す", () => {
    expect(moodleBadgeClassIdCandidates(NEW_53)).toEqual([
      NEW_53,
      OLD_53,
      "https://lms53.example.org/badges/json/badge.php?id=2",
    ]);
    expect(moodleBadgeClassIdCandidates(OLD_45)).toEqual([
      OLD_45,
      "https://lms45.example.org/badges/json/badge.php?id=2&obversion=v2p0",
      "https://lms45.example.org/badges/json/badge.php?id=2",
    ]);
  });

  test("Moodle のバッジの ID でなければ、渡された ID だけ", () => {
    expect(moodleBadgeClassIdCandidates("https://badges.example.org/class/1")).toEqual([
      "https://badges.example.org/class/1",
    ]);
  });
});

describe("newFormBadgeJsonUrl", () => {
  test("旧い形の ID なら、5.2 以降でバッジの JSON を返す URL", () => {
    expect(newFormBadgeJsonUrl(OLD_53)).toBe("https://lms53.example.org/badges/json/badge.php?id=2");
  });

  test("新しい形の ID や、Moodle のバッジの ID でなければ null", () => {
    expect(newFormBadgeJsonUrl(NEW_53)).toBeNull();
    expect(newFormBadgeJsonUrl("https://badges.example.org/class/1")).toBeNull();
  });
});

describe("getAlignments", () => {
  test("4.5 の alignments と、5.2 以降の alignment のどちらも読む", () => {
    expect(getAlignments(badge45)).toHaveLength(2);
    expect(getAlignments(badgeUpgraded53)).toEqual([
      { targetName: "テストコース", targetUrl: "https://lms53.example.org/course/view.php?id=2" },
      { targetName: "第1回 (v1.0)", targetUrl: "https://lms53.example.org/badges/badge_json.php?id=1" },
    ]);
    expect(getAlignments(badgeNew53)[1]).toEqual({
      targetName: "第1回 (v2.0)",
      targetUrl: "https://lms53.example.org/badges/json/badge.php?id=21",
    });
    expect(getAlignments(assertion45.badge)).toHaveLength(2);
    expect(getAlignments(assertionUpgraded53.badge)).toHaveLength(2);
  });

  test("関連づけのないバッジ・削除されたバッジ・JSON がないときは空", () => {
    expect(getAlignments(badgeWithoutAlignments45)).toEqual([]);
    expect(getAlignments(badgeDeleted45)).toEqual([]);
    expect(getAlignments(badgeDeleted53)).toEqual([]);
    expect(getAlignments(undefined)).toEqual([]);
    expect(getAlignments({ alignment: [{ targetName: "URL なし" }] })).toEqual([]);
  });
});

describe("getBadgeImageUrl", () => {
  test("4.5 のオブジェクト（image.id）と、5.2 以降の URL の文字列のどちらも読む", () => {
    expect(getBadgeImageUrl(badge45)).toBe("https://lms45.example.org/pluginfile.php/1/badges/badgeimage/2/f3");
    expect(getBadgeImageUrl(badgeUpgraded53)).toBe("https://lms53.example.org/pluginfile.php/1/badges/badgeimage/2/f3");
    expect(getBadgeImageUrl(assertionNew53.badge)).toBe(
      "https://lms53.example.org/pluginfile.php/1/badges/badgeimage/20/f3",
    );
  });

  test("画像がないときは空文字", () => {
    expect(getBadgeImageUrl(badgeDeleted53)).toBe("");
    expect(getBadgeImageUrl(null)).toBe("");
    expect(getBadgeImageUrl({ image: { author: "x" } })).toBe("");
  });
});
