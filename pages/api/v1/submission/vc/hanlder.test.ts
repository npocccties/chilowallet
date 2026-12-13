import { NextApiRequest, NextApiResponse } from "next";
import { createRequest, createResponse } from "node-mocks-http";


import { sendCabinetForVc } from "@/server/services/submission.service";
import { getWalletId } from "@/server/services/wallet.service";
import { api } from "@/share/api";
import { loginJwt } from "@/test-server/mocks/api/login/cookie";

import handler from "./index.api";

type ApiRequest = NextApiRequest & ReturnType<typeof createRequest>;
type ApiResponse = NextApiResponse & ReturnType<typeof createResponse>;

jest.mock("@/server/services/wallet.service");
jest.mock("@/server/services/submission.service");

const mockSendCabinetForVc = sendCabinetForVc as jest.MockedFunction<typeof sendCabinetForVc>;
const mockGetWalletId = getWalletId as jest.MockedFunction<typeof getWalletId>;

afterEach(() => {
  jest.resetAllMocks();
});

describe(api.v1.badge.metadata, () => {
  test("bodyが空だった場合に400が返る", async () => {
    const mockReq = createRequest<ApiRequest>({
      body: {},
    });
    const mockRes = createResponse<ApiResponse>();

    await handler(mockReq, mockRes);
    expect(mockRes.statusCode).toEqual(400);
    expect(mockSendCabinetForVc).not.toHaveBeenCalled();
  });

  test("cabinetへのapiリクエストが完了し、レスポンスデータと200が返る", async () => {
    const mockReq = createRequest<ApiRequest>({
      body: {
        consumerId: 1,
        email: "xxx@example.com",
        badgeVcId: 1,
        externalLinkageId: "yyy@example.com",
      },
      cookies: {
        session_cookie: loginJwt,
      },
    });
    mockGetWalletId.mockResolvedValue(10);
    mockSendCabinetForVc.mockResolvedValue({ reason_msg: "success", reason_code: 0 });
    const mockRes = createResponse<ApiResponse>();

    await handler(mockReq, mockRes);
    expect(mockRes.statusCode).toEqual(200);
    expect(mockRes._getJSONData()).toEqual({ result: "success", reason_code: 0 });
    expect(mockSendCabinetForVc).toHaveBeenCalledTimes(1);
    expect(mockSendCabinetForVc).toHaveBeenCalledWith({
      badgeVcId: 1,
      consumerId: 1,
      walletId: 10,
      email: "xxx@example.com",
      externalLinkageId: "yyy@example.com",
    });
  });
});
