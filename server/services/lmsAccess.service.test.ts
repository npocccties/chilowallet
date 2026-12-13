import axios from "axios";

import { getBadgeJson } from "./lmsAccess.service";

import badge45 from "@/test-server/fixtures/moodle45/badge.json";
import badgeOldUrl53 from "@/test-server/fixtures/moodle53/badge_old_url.json";
import badgeUpgraded53 from "@/test-server/fixtures/moodle53/badge_upgraded.json";

jest.mock("axios");
// 取得の試行は 1 回だけにする（回数と待ち時間は環境変数から読むため、テストでは決めておく）
jest.mock("@/configs/retry", () => ({ moodleRetryConfig: { count: 1, time: 0 } }));

const mockAxiosGet = axios.get as jest.Mock;

beforeEach(() => {
  jest.resetAllMocks();
});

describe("getBadgeJson", () => {
  test("Moodle 4.5：旧い形の ID でバッジの JSON を取る", async () => {
    mockAxiosGet.mockResolvedValue({ data: badge45 });

    await expect(getBadgeJson("https://lms45.example.org/badges/badge_json.php?id=2")).resolves.toEqual(badge45);
    expect(mockAxiosGet).toHaveBeenCalledTimes(1);
  });

  test("Moodle 5.3：旧い形の ID で発行者の JSON が返ったら、新しい形の URL で取り直す", async () => {
    mockAxiosGet.mockResolvedValueOnce({ data: badgeOldUrl53 }).mockResolvedValueOnce({ data: badgeUpgraded53 });

    await expect(getBadgeJson("https://lms53.example.org/badges/badge_json.php?id=2")).resolves.toEqual(
      badgeUpgraded53,
    );
    expect(mockAxiosGet).toHaveBeenNthCalledWith(2, "https://lms53.example.org/badges/json/badge.php?id=2");
  });

  test("Moodle 5.3：新しい形の ID なら、そのまま取る", async () => {
    mockAxiosGet.mockResolvedValue({ data: badgeUpgraded53 });

    await expect(getBadgeJson(badgeUpgraded53.id)).resolves.toEqual(badgeUpgraded53);
    expect(mockAxiosGet).toHaveBeenCalledTimes(1);
  });
});
