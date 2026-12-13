import { createVcDetailData, getKnowledgeBadges } from "./credentialDetail.service";

import badge45 from "@/test-server/fixtures/moodle45/badge.json";
import badgeDeleted45 from "@/test-server/fixtures/moodle45/badge_deleted.json";
import badgeWithoutAlignments45 from "@/test-server/fixtures/moodle45/badge_without_alignments.json";
import assertionNew53 from "@/test-server/fixtures/moodle53/assertion_new.json";
import badgeUpgraded53 from "@/test-server/fixtures/moodle53/badge_upgraded.json";
import { WisdomBadgeInfo } from "@/types/BadgeInfo";

jest.mock("./wallet.service");
jest.mock("../repository/credentialDetail");

describe("getKnowledgeBadges（Moodle 4.5 のバッジ JSON）", () => {
  test("alignments のうち /badges を知識バッジ、/course をコースとして分ける", async () => {
    const { courseInfo, knowledgeBadges } = await getKnowledgeBadges(badge45 as WisdomBadgeInfo);

    expect(courseInfo).toEqual({
      targetName: "テストコース",
      targetUrl: "https://lms45.example.org/course/view.php?id=2",
    });
    expect(knowledgeBadges).toEqual([{ badgeName: "第1回 (v1.0)" }]);
  });

  test("関連づけ（alignments）のないバッジでは、例外にせず、コース情報なし・知識バッジ 0 件を返す", async () => {
    await expect(getKnowledgeBadges(badgeWithoutAlignments45 as unknown as WisdomBadgeInfo)).resolves.toEqual({
      courseInfo: undefined,
      knowledgeBadges: [],
    });
  });

  test("削除されたバッジ（4.5 は 200 でエラーの JSON を返す）では、例外にせず、コース情報なし・知識バッジ 0 件を返す", async () => {
    await expect(getKnowledgeBadges(badgeDeleted45 as unknown as WisdomBadgeInfo)).resolves.toEqual({
      courseInfo: undefined,
      knowledgeBadges: [],
    });
  });
});

describe("getKnowledgeBadges（Moodle 5.3 のバッジ JSON）", () => {
  test.each([
    ["4.5 から上げたバッジ", badgeUpgraded53, "第1回 (v1.0)"],
    ["5.3 で新しく作ったバッジ（VC に埋め込まれた授与の中のバッジ）", assertionNew53.badge, "第1回 (v2.0)"],
  ])("%s：alignment のうち /badges を知識バッジ、/course をコースとして分ける", async (_label, badge, knowledgeName) => {
    const { courseInfo, knowledgeBadges } = await getKnowledgeBadges(badge as unknown as WisdomBadgeInfo);

    expect(courseInfo).toEqual({
      targetName: "テストコース",
      targetUrl: "https://lms53.example.org/course/view.php?id=2",
    });
    expect(knowledgeBadges).toEqual([{ badgeName: knowledgeName }]);
  });
});

describe("createVcDetailData", () => {
  test("コースの関連づけがないバッジでは、コース情報を空にする", () => {
    const badgeVc = {
      badgeVcId: 16,
      badgeName: "テストコース (v1.0)",
      badgeEarnerEmail: "learner1@example.org",
      badgeIssuerName: "テスト用の発行者",
      badgeIssuedon: new Date("2026-09-06T02:41:13Z"),
      badgeExpires: null,
    };

    const detail = createVcDetailData(badgeVc as never, [], undefined, "説明");

    expect(detail.courseUrl).toBe("");
  });
});
