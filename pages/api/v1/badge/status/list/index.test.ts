import { NextApiRequest, NextApiResponse } from "next";
import { createRequest, createResponse } from "node-mocks-http";


import { errors } from "@/constants/error";
import { findAllLmsList } from "@/server/repository/lmsList";
import { getVcBadge, getVcBadges } from "@/server/services/badgeList.service";
import { getCourseListFromMoodle } from "@/server/services/courseList.service";
import { getBadgeJson, myBadgesList, myOpenBadge } from "@/server/services/lmsAccess.service";
import { getWalletId } from "@/server/services/wallet.service";
import assertion45 from "@/test-server/fixtures/moodle45/assertion.json";
import badge45 from "@/test-server/fixtures/moodle45/badge.json";
import badgeDeleted45 from "@/test-server/fixtures/moodle45/badge_deleted.json";
import badgeWithoutAlignments45 from "@/test-server/fixtures/moodle45/badge_without_alignments.json";
import assertionNew53 from "@/test-server/fixtures/moodle53/assertion_new.json";
import assertionUpgraded53 from "@/test-server/fixtures/moodle53/assertion_upgraded.json";
import badgeNew53 from "@/test-server/fixtures/moodle53/badge_new.json";
import badgeUpgraded53 from "@/test-server/fixtures/moodle53/badge_upgraded.json";
import { loginJwt } from "@/test-server/mocks/api/login/cookie";

import handler from "./index.api";

type ApiRequest = NextApiRequest & ReturnType<typeof createRequest>;
type ApiResponse = NextApiResponse & ReturnType<typeof createResponse>;

jest.mock("@/server/repository/lmsList");
jest.mock("@/server/repository/credentialDetail");
jest.mock("@/server/services/badgeList.service");
jest.mock("@/server/services/courseList.service");
jest.mock("@/server/services/lmsAccess.service");
jest.mock("@/server/services/wallet.service");

const mockFindAllLmsList = findAllLmsList as jest.Mock;
const mockGetVcBadges = getVcBadges as jest.Mock;
const mockGetVcBadge = getVcBadge as jest.Mock;
const mockGetCourseListFromMoodle = getCourseListFromMoodle as jest.Mock;
const mockMyBadgesList = myBadgesList as jest.Mock;
const mockMyOpenBadge = myOpenBadge as jest.Mock;
const mockGetBadgeJson = getBadgeJson as jest.Mock;
const mockGetWalletId = getWalletId as jest.Mock;

const LMS_URL = "https://lms45.example.org";
const lms45 = { lmsId: 1, lmsName: "テスト用の Moodle", lmsUrl: LMS_URL, ssoEnabled: true };
const course2 = {
  id: 2,
  fullname: "テストコース",
  shortname: "test",
  summary: "テスト用のコース",
  startdate: 1767193200,
  enddate: 0,
  lastaccess: 1788665000,
};

const callApi = async () => {
  const req = createRequest<ApiRequest>({
    method: "GET",
    headers: { host: "wallet.example.org" },
    cookies: { session_cookie: loginJwt },
  });
  const res = createResponse<ApiResponse>();
  await handler(req, res);
  return res;
};

describe("GET /api/v1/badge/status/list（Moodle 4.5 のバッジ）", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockGetWalletId.mockResolvedValue(10);
    mockFindAllLmsList.mockResolvedValue([lms45]);
    mockGetVcBadges.mockResolvedValue([]);
    mockGetVcBadge.mockResolvedValue(null);
    mockGetCourseListFromMoodle.mockResolvedValue([course2]);
    mockMyBadgesList.mockResolvedValue([{ id: 2, uniquehash: "0123456789abcdef0123456789abcdef01234567", dateissued: 1788662473 }]);
    mockMyOpenBadge.mockResolvedValue(assertion45);
  });

  test("授与の badge.id でバッジ JSON を取り、alignments のコースの URL からコースを結びつける", async () => {
    mockGetBadgeJson.mockResolvedValue(badge45);

    const res = await callApi();

    expect(res.statusCode).toBe(200);
    expect(mockMyOpenBadge).toHaveBeenCalledWith("0123456789abcdef0123456789abcdef01234567", LMS_URL);
    expect(mockGetBadgeJson).toHaveBeenCalledWith(`${LMS_URL}/badges/badge_json.php?id=2`);
    const { error_code, lms_badge_count, lms_badge_list } = res._getJSONData().user_badgestatuslist;
    expect(error_code).toBe("");
    expect(lms_badge_count).toBe(1);
    expect(lms_badge_list[0]).toEqual(
      expect.objectContaining({
        enrolled: true,
        issued: true,
        imported: false,
        submitted: false,
        lms_id: 1,
        lms_url: LMS_URL,
        course_id: 2,
        course_name: "テストコース",
        badge_class_id: `${LMS_URL}/badges/badge_json.php?id=2`,
        badge_name: "テストコース (v1.0)",
        badge_json: JSON.stringify(badge45),
      }),
    );
  });

  test("関連づけ（alignments）のないバッジは E10005 になり、コースはバッジと別の行で返す", async () => {
    mockMyOpenBadge.mockResolvedValue({
      ...assertion45,
      badge: { ...assertion45.badge, id: badgeWithoutAlignments45.id },
    });
    mockGetBadgeJson.mockResolvedValue(badgeWithoutAlignments45);

    const res = await callApi();

    const { error_code, lms_badge_list } = res._getJSONData().user_badgestatuslist;
    expect(res.statusCode).toBe(200);
    expect(error_code).toBe(errors.E10005);
    expect(lms_badge_list).toHaveLength(2);
    expect(lms_badge_list[0]).toEqual(
      expect.objectContaining({ enrolled: false, issued: true, badge_class_id: badgeWithoutAlignments45.id }),
    );
    // JSON にしたとき undefined の項目は消える
    expect(lms_badge_list[0]).not.toHaveProperty("course_id");
    expect(lms_badge_list[1]).toEqual(
      expect.objectContaining({ enrolled: true, issued: false, course_id: 2, badge_class_id: null }),
    );
  });

  test("削除されたバッジ（4.5 は 200 でエラーの JSON を返す）は、授与済みとして扱わない", async () => {
    mockGetBadgeJson.mockResolvedValue(badgeDeleted45);

    const res = await callApi();

    const { error_code, lms_badge_list } = res._getJSONData().user_badgestatuslist;
    expect(res.statusCode).toBe(200);
    expect(error_code).toBe(errors.E10005);
    expect(lms_badge_list[0]).toEqual(expect.objectContaining({ issued: false, enrolled: false }));
    expect(lms_badge_list[0]).not.toHaveProperty("issued_at");
  });

  test("バッジ JSON を取れなければ E10004", async () => {
    mockGetBadgeJson.mockRejectedValue(new Error("Request failed with status code 410"));

    const res = await callApi();

    const { error_code, lms_badge_list } = res._getJSONData().user_badgestatuslist;
    expect(res.statusCode).toBe(200);
    expect(error_code).toBe(errors.E10004);
    expect(lms_badge_list[0]).toEqual(expect.objectContaining({ enrolled: false, badge_class_id: `${LMS_URL}/badges/badge_json.php?id=2` }));
    // 今の動き：issued が false ではなく undefined になり、JSON にしたとき項目ごと消える
    expect(lms_badge_list[0]).not.toHaveProperty("issued");
  });

  test("授与の JSON を取れなければ E10003", async () => {
    mockMyOpenBadge.mockRejectedValue(new Error("network error"));
    mockGetBadgeJson.mockRejectedValue(new Error("invalid url"));

    const res = await callApi();

    expect(res.statusCode).toBe(200);
    expect(res._getJSONData().user_badgestatuslist.error_code).toBe(errors.E10003);
  });
});

describe("GET /api/v1/badge/status/list（Moodle 5.3 のバッジ）", () => {
  const LMS53_URL = "https://lms53.example.org";
  const lms53 = { lmsId: 3, lmsName: "テスト用の Moodle 5.3", lmsUrl: LMS53_URL, ssoEnabled: true };

  beforeEach(() => {
    jest.resetAllMocks();
    mockGetWalletId.mockResolvedValue(10);
    mockFindAllLmsList.mockResolvedValue([lms53]);
    mockGetVcBadges.mockResolvedValue([]);
    mockGetVcBadge.mockResolvedValue(null);
    mockGetCourseListFromMoodle.mockResolvedValue([course2]);
  });

  test.each([
    ["4.5 から上げたバッジ", assertionUpgraded53, badgeUpgraded53, "0123456789abcdef0123456789abcdef01234567"],
    ["5.3 で新しく作ったバッジ", assertionNew53, badgeNew53, "fedcba9876543210fedcba9876543210fedcba98"],
  ])("%s：alignment のコースの URL からコースを結びつけ、エラーにしない", async (_label, assertion, badge, hash) => {
    mockMyBadgesList.mockResolvedValue([{ id: 2, uniquehash: hash, dateissued: 1788662473 }]);
    mockMyOpenBadge.mockResolvedValue(assertion);
    mockGetBadgeJson.mockResolvedValue(badge);

    const res = await callApi();

    expect(res.statusCode).toBe(200);
    expect(mockGetBadgeJson).toHaveBeenCalledWith(assertion.badge.id);
    const { error_code, lms_badge_list } = res._getJSONData().user_badgestatuslist;
    expect(error_code).toBe("");
    expect(lms_badge_list).toHaveLength(1);
    expect(lms_badge_list[0]).toEqual(
      expect.objectContaining({
        enrolled: true,
        issued: true,
        imported: false,
        course_id: 2,
        badge_class_id: badge.id,
      }),
    );
  });

  test("取り込み済みのバッジを、新しい形のバッジの ID で探す（DB の旧い形の ID との照合は getVcBadge が受け持つ）", async () => {
    mockMyBadgesList.mockResolvedValue([
      { id: 2, uniquehash: "0123456789abcdef0123456789abcdef01234567", dateissued: 1788662473 },
    ]);
    mockMyOpenBadge.mockResolvedValue(assertionUpgraded53);
    mockGetBadgeJson.mockResolvedValue(badgeUpgraded53);
    mockGetVcBadge.mockResolvedValue({
      badgeVcId: 16,
      badgeExpires: null,
      createdAt: new Date("2026-12-13T04:49:25Z"),
      badgeIssuerName: "テスト用の発行者",
      badgeName: "テストコース (v1.0)",
    });

    const res = await callApi();

    expect(mockGetVcBadge).toHaveBeenCalledWith(badgeUpgraded53.id, 10, 3);
    const { lms_badge_list } = res._getJSONData().user_badgestatuslist;
    expect(lms_badge_list[0]).toEqual(expect.objectContaining({ imported: true, badge_vc_id: 16 }));
  });
});
