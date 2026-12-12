import { getKnowledgeBadges } from "./credentialDetail.service";

import badge45 from "@/test-server/fixtures/moodle45/badge.json";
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
});
