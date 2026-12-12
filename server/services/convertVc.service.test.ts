import { convertVcFromBadge } from "./convertVc.service";
import { issue } from "./issue.service";
import { issueRequest } from "./issueRequest.service";
import { getBadgeClassById, setOpenBadgeMetadataToImage } from "./openBadge.service";
import { registerBadgeVc } from "./registerBadgeVc.service";
import { verifyVcRequest } from "./verifyVcReqest.service";
import { getWalletId } from "./wallet.service";

import { calcPinhash, getRequestFromVCRequest } from "@/lib/utils";
import assertion45 from "@/test-server/fixtures/moodle45/assertion.json";
import badge45 from "@/test-server/fixtures/moodle45/badge.json";
import { BadgeMetaData } from "@/types/badgeInfo/metaData";

jest.mock("./issue.service");
jest.mock("./issueRequest.service");
jest.mock("./manifest.service");
jest.mock("./openBadge.service");
jest.mock("./registerBadgeVc.service");
jest.mock("./verifyVcReqest.service");
jest.mock("./wallet.service");
jest.mock("@/lib/utils");

const mockSetOpenBadgeMetadataToImage = setOpenBadgeMetadataToImage as jest.Mock;
const mockGetBadgeClassById = getBadgeClassById as jest.Mock;
const mockIssueRequest = issueRequest as jest.Mock;
const mockVerifyVcRequest = verifyVcRequest as jest.Mock;
const mockGetRequestFromVCRequest = getRequestFromVCRequest as jest.Mock;
const mockCalcPinhash = calcPinhash as jest.Mock;
const mockIssue = issue as jest.Mock;
const mockGetWalletId = getWalletId as jest.Mock;
const mockRegisterBadgeVc = registerBadgeVc as jest.Mock;

const badgeMetaData = assertion45 as unknown as BadgeMetaData;

describe("convertVcFromBadge（Moodle 4.5 の授与）", () => {
  const OLD_ENV = process.env;

  beforeEach(() => {
    jest.resetAllMocks();
    process.env = {
      ...OLD_ENV,
      vc_manifest_url: "https://issuer.example.org/manifest",
      vc_credential_issuer: "did:web:issuer.example.org",
    };
    mockSetOpenBadgeMetadataToImage.mockResolvedValue("baked-image");
    mockGetBadgeClassById.mockResolvedValue(badge45);
    mockIssueRequest.mockResolvedValue({ pin: 1234, url: "openid-vc://example" });
    mockVerifyVcRequest.mockResolvedValue("vc-request-jwt");
    mockGetRequestFromVCRequest.mockReturnValue({ vcRequest: { pin: { salt: "salt" } } });
    mockCalcPinhash.mockResolvedValue("pinhash");
    mockIssue.mockResolvedValue("vc-jwt");
    mockGetWalletId.mockResolvedValue(10);
  });

  afterAll(() => {
    process.env = OLD_ENV;
  });

  test("授与の画像（data URI）の base64 の部分にメタデータを埋め込み、badge.id のバッジクラスで発行して保存する", async () => {
    await convertVcFromBadge({
      apiPath: "/api/v1/badge/convert",
      badgeMetaData,
      email: "learner1@example.org",
      eppn: "learner1@example.org",
      lmsId: 1,
      lmsName: "テスト用の Moodle",
      uniquehash: "0123456789abcdef0123456789abcdef01234567",
    });

    const [imageBase64, metadata] = mockSetOpenBadgeMetadataToImage.mock.calls[0];
    expect(assertion45.badge.image.startsWith("data:image/png;base64,")).toBe(true);
    expect(imageBase64).toBe(assertion45.badge.image.split(",")[1]);
    expect(metadata).toBe(badgeMetaData);

    expect(mockGetBadgeClassById).toHaveBeenCalledWith("https://lms45.example.org/badges/badge_json.php?id=2");
    expect(mockIssueRequest).toHaveBeenCalledWith(
      "https://issuer.example.org/manifest",
      badge45,
      assertion45.verify.url,
      "learner1@example.org",
      "learner1@example.org",
      "baked-image",
      "2026-09-06T11:41:13+09:00",
      undefined,
    );
    expect(mockVerifyVcRequest).toHaveBeenCalledWith("openid-vc://example");
    expect(mockCalcPinhash).toHaveBeenCalledWith("1234", "salt");
    expect(mockIssue).toHaveBeenCalledWith(
      { pin: { salt: "salt" } },
      "https://issuer.example.org/manifest",
      "did:web:issuer.example.org",
      {},
      { pin: "pinhash" },
    );
    expect(mockGetWalletId).toHaveBeenCalledWith("learner1@example.org");
    expect(mockRegisterBadgeVc).toHaveBeenCalledWith({
      walletId: 10,
      lmsId: 1,
      lmsName: "テスト用の Moodle",
      uniquehash: "0123456789abcdef0123456789abcdef01234567",
      badgeMetaData,
      email: "learner1@example.org",
      vcJwt: "vc-jwt",
    });
  });
});
