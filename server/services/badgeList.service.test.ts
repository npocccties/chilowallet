import { getVcBadge } from "./badgeList.service";

import prisma from "@/lib/prisma";

jest.mock("@/lib/prisma", () => ({
  __esModule: true,
  default: { badgeVc: { findFirst: jest.fn(), findMany: jest.fn() } },
}));
jest.mock("./lmsAccess.service");

const mockFindFirst = prisma.badgeVc.findFirst as jest.Mock;

beforeEach(() => {
  jest.resetAllMocks();
});

describe("getVcBadge", () => {
  test("Moodle 5.3 の新しい形の ID で、旧い形で取り込んだバッジも探す", async () => {
    mockFindFirst.mockResolvedValue({ badgeVcId: 16 });

    await expect(
      getVcBadge("https://lms53.example.org/badges/json/badge.php?id=2&obversion=v2p0", 10, 3),
    ).resolves.toEqual({ badgeVcId: 16 });

    expect(mockFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          badgeClassId: {
            in: [
              "https://lms53.example.org/badges/json/badge.php?id=2&obversion=v2p0",
              "https://lms53.example.org/badges/badge_json.php?id=2",
              "https://lms53.example.org/badges/json/badge.php?id=2",
            ],
          },
          walletId: 10,
          lmsId: 3,
        },
      }),
    );
  });

  test("ウォレットがなければ、DB を探さずに null", async () => {
    await expect(getVcBadge("https://lms53.example.org/badges/badge_json.php?id=2", null, 3)).resolves.toBeNull();
    expect(mockFindFirst).not.toHaveBeenCalled();
  });

  test("見つからなければ null", async () => {
    mockFindFirst.mockResolvedValue(null);
    await expect(getVcBadge("https://lms45.example.org/badges/badge_json.php?id=2", 10, 1)).resolves.toBeNull();
  });
});
