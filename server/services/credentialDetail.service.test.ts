import { getKnowledgeBadges } from "./credentialDetail.service";

import badge45 from "@/test-server/fixtures/moodle45/badge.json";
import badgeDeleted45 from "@/test-server/fixtures/moodle45/badge_deleted.json";
import badgeWithoutAlignments45 from "@/test-server/fixtures/moodle45/badge_without_alignments.json";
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

  // 以下は、あるべき動きではなく今の動きを固めるもの。Moodle 5.2 以降への対応で直すときに書き換える
  test("関連づけ（alignments）のないバッジでは、例外になる（今の動き）", async () => {
    await expect(getKnowledgeBadges(badgeWithoutAlignments45 as unknown as WisdomBadgeInfo)).rejects.toThrow(TypeError);
  });

  test("削除されたバッジ（4.5 は 200 でエラーの JSON を返す）では、例外になる（今の動き）", async () => {
    await expect(getKnowledgeBadges(badgeDeleted45 as unknown as WisdomBadgeInfo)).rejects.toThrow(TypeError);
  });
});
