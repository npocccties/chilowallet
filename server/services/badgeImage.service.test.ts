import axios from "axios";

import { getBadgeImageBase64 } from "./badgeImage.service";

import { findAllLmsList } from "@/server/repository/lmsList";
import assertion45 from "@/test-server/fixtures/moodle45/assertion.json";
import assertionNew53 from "@/test-server/fixtures/moodle53/assertion_new.json";

jest.mock("axios");
jest.mock("@/server/repository/lmsList");

const mockAxiosGet = axios.get as jest.Mock;
const mockFindAllLmsList = findAllLmsList as jest.Mock;

// 1x1 の PNG
const PNG_BASE64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4//8/AwAI/AL+p5qgoAAAAABJRU5ErkJggg==";
const PNG = Buffer.from(PNG_BASE64, "base64");

const lms53 = { lmsId: 3, lmsName: "テスト用の Moodle 5.3", lmsUrl: "https://lms53.example.org", ssoEnabled: true };

beforeEach(() => {
  jest.resetAllMocks();
  mockFindAllLmsList.mockResolvedValue([lms53]);
});

describe("getBadgeImageBase64（Moodle 4.5：データ URI）", () => {
  test("データ URI から base64 の部分を返し、取りに行かない", async () => {
    await expect(getBadgeImageBase64(assertion45.badge.image, 1)).resolves.toBe(PNG_BASE64);
    expect(mockAxiosGet).not.toHaveBeenCalled();
  });

  test("PNG でないデータ URI は受け付けない", async () => {
    await expect(getBadgeImageBase64("data:image/svg+xml;base64,PHN2Zy8+", 1)).rejects.toThrow("not a base64 PNG");
  });

  test("PNG のデータ URI でも、中身が PNG でなければ受け付けない", async () => {
    await expect(getBadgeImageBase64("data:image/png;base64,PHN2Zy8+", 1)).rejects.toThrow("not a PNG");
  });
});

describe("getBadgeImageBase64（Moodle 5.2 以降：画像の URL）", () => {
  test("取り込み先の LMS の画像を、転送をたどらずに取って base64 で返す", async () => {
    mockAxiosGet.mockResolvedValue({ headers: { "content-type": "image/png" }, data: PNG });

    await expect(getBadgeImageBase64(assertionNew53.badge.image, 3)).resolves.toBe(PNG_BASE64);
    expect(mockAxiosGet).toHaveBeenCalledWith(
      "https://lms53.example.org/pluginfile.php/1/badges/badgeimage/20/f3",
      expect.objectContaining({ responseType: "arraybuffer", maxRedirects: 0 }),
    );
  });

  test("取り込み先の LMS と違う場所の画像は、取りに行かない", async () => {
    await expect(getBadgeImageBase64("https://other.example.org/image.png", 3)).rejects.toThrow("not on the lms");
    expect(mockAxiosGet).not.toHaveBeenCalled();
  });

  test("取り込み先の LMS が見つからなければ、取りに行かない", async () => {
    await expect(getBadgeImageBase64(assertionNew53.badge.image, 99)).rejects.toThrow("lms not found");
    expect(mockAxiosGet).not.toHaveBeenCalled();
  });

  test("PNG でない応答は受け付けない", async () => {
    mockAxiosGet.mockResolvedValue({ headers: { "content-type": "text/html" }, data: Buffer.from("<html></html>") });

    await expect(getBadgeImageBase64(assertionNew53.badge.image, 3)).rejects.toThrow("not a PNG");
  });

  test("content-type が PNG でも、中身が PNG でなければ受け付けない", async () => {
    mockAxiosGet.mockResolvedValue({ headers: { "content-type": "image/png" }, data: Buffer.from("not png") });

    await expect(getBadgeImageBase64(assertionNew53.badge.image, 3)).rejects.toThrow("not a PNG");
  });

  test("画像がない・URL でもデータ URI でもないときは受け付けない", async () => {
    await expect(getBadgeImageBase64(undefined, 3)).rejects.toThrow("missing");
    await expect(getBadgeImageBase64("not an image", 3)).rejects.toThrow("neither a data URI nor a URL");
  });
});
