import { z } from "zod";


import { errors } from "@/constants/error";
import { logEndForApi, logStartForApi, logStatus } from "@/constants/log";
import { loggerError, loggerInfo, loggerWarn } from "@/lib/logger";
import { getUserInfoFormJwt } from "@/lib/userInfo";
import { convertVcFromBadge } from "@/server/services/convertVc.service";
import { validateOpenBadge } from "@/server/services/openBadge.service";
import { getWalletId } from "@/server/services/wallet.service";
import { api } from "@/share/api";
import { BadgeImportRequestParam } from "@/types/api/badge";
import { ErrorResponse } from "@/types/api/error";

import type { NextApiRequest, NextApiResponse } from "next";

type RequestBody = BadgeImportRequestParam;

const apiPath = api.v1.badge.convert;

const querySchema = z.object({
  uniquehash: z.string(),
  email: z.string().email(),
  lmsId: z.number(),
  lmsName: z.string(),
});

export default async function handler(req: NextApiRequest, res: NextApiResponse<void | ErrorResponse>) {
  loggerInfo(`${logStartForApi(apiPath)}`);

  const { uniquehash, email, badgeMetaData, lmsId, lmsName }: RequestBody = req.body;
  
  const session_cookie = req.cookies.session_cookie;
  const { eppn } = getUserInfoFormJwt(session_cookie);

  if (!eppn) {
    return res.status(401).json({ error: { errorMessage: errors.unAuthrizedError.detail.noSession } });
  }

  let walletId = 0;
  // ロギングのための情報取得につき、エラー発生しても回避しない。
  try {
    walletId = await getWalletId(eppn);
  } catch {
    loggerWarn("Not found walletId")
  }
  const logId = `[ wId: ${walletId}, uh: ${uniquehash} ]`;

  loggerInfo(`${logId} ${apiPath} request body`, { uniquehash, email, lmsId, lmsName });

  const result = querySchema.safeParse(req.body);
  if (!result.success) {
    // APIのリクエストが、スキーマ通りでない場合はエラー。
    loggerError(`${logId} ${logStatus.error} invalid API parameter for querySchema`, req.body);
    return res.status(400).json({ error: { errorMessage: errors.response400.message } });
  }

  try {
    const validation = await validateOpenBadge(email, badgeMetaData);
    loggerInfo(`${logId} openbadge validation result`, validation);
    if (validation.status === "invalid") {
      // バッジ自体が不正。
      loggerError(`${logId} ${logStatus.error} open badge validation failed: ${validation.reason}`);
      return res.status(400).json({ error: { errorMessage: errors.validation.openBadge } });
    }
    if (validation.status === "unavailable") {
      // 検証サービスや発行元に接続できないなど、一時的な理由で検証できなかった。
      loggerError(`${logId} ${logStatus.error} open badge validation unavailable: ${validation.reason}`);
      return res.status(503).json({ error: { errorMessage: errors.validation.openBadgeUnavailable } });
    }
  } catch (e) {
    loggerError(`${logId} ${logStatus.error} open badge validation threw an unexpected error`, e?.message);
    return res.status(500).json({ error: { errorMessage: errors.response500.message } });
  }

  try {
    await convertVcFromBadge({ apiPath, badgeMetaData, email, eppn, lmsId, lmsName, uniquehash });
    loggerInfo(`${logId} ${logStatus.success} ${apiPath} badge converted`);

    return res.status(200).json();
  } catch (e) {
    loggerError(`${logId} ${logStatus.error} ${apiPath} badge vc convert failed`, e.message);

    return res.status(500).json({ error: { errorMessage: errors.vcImportFailed, detail: e } });
  } finally {
    loggerInfo(logEndForApi(apiPath));
  }
}
