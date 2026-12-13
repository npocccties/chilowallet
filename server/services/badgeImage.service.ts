import axios from "axios";

import { findAllLmsList } from "@/server/repository/lmsList";

// 画像の取得を打ち切るまでの時間と、受け取る大きさの上限
const IMAGE_FETCH_TIMEOUT_MS = 10_000;
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * 授与の中のバッジの画像を、base64（data URI の接頭辞なし）で返す。
 * - Moodle 4.5 まで：データ URI（"data:image/png;base64,..."）
 * - Moodle 5.2 以降：画像の URL
 *
 * URL のときは、取り込み先の LMS（lmsId）と同じ場所の画像だけを取る。
 * バッジのデータは画面から送られてくるので、ほかの場所を取りに行かないようにする（転送もたどらない）。
 * VC に埋め込むので、PNG だけを受け付ける。
 */
export const getBadgeImageBase64 = async (image: unknown, lmsId: number): Promise<string> => {
  if (typeof image !== "string" || image === "") {
    throw new Error("badge image is missing");
  }

  if (image.startsWith("data:")) {
    const [header, data] = image.split(",", 2);
    if (!data || !/^data:image\/png;base64$/i.test(header)) {
      throw new Error("badge image is not a base64 PNG data URI");
    }
    // 4.5 までのデータ URI も、中身が PNG であることを確かめる（URL のときと同じ）
    if (!Buffer.from(data, "base64").subarray(0, 8).equals(PNG_SIGNATURE)) {
      throw new Error("badge image is not a PNG");
    }
    return data;
  }

  let imageUrl: URL;
  try {
    imageUrl = new URL(image);
  } catch {
    throw new Error("badge image is neither a data URI nor a URL");
  }

  const lms = (await findAllLmsList()).find((item) => item.lmsId === lmsId);
  if (!lms) {
    throw new Error(`lms not found. lmsId: ${lmsId}`);
  }
  let lmsOrigin: string;
  try {
    lmsOrigin = new URL(lms.lmsUrl).origin;
  } catch {
    throw new Error(`invalid lms url. lmsId: ${lmsId}`);
  }
  if (imageUrl.origin !== lmsOrigin) {
    throw new Error(`badge image is not on the lms. image origin: ${imageUrl.origin} lmsId: ${lmsId}`);
  }

  const res = await axios.get<ArrayBuffer>(imageUrl.href, {
    responseType: "arraybuffer",
    timeout: IMAGE_FETCH_TIMEOUT_MS,
    maxRedirects: 0,
    maxContentLength: IMAGE_MAX_BYTES,
  });
  const contentType = String(res.headers?.["content-type"] ?? "");
  const body = Buffer.from(res.data);
  if (!contentType.toLowerCase().startsWith("image/png") || !body.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error(`badge image is not a PNG. content-type: ${contentType}`);
  }
  return body.toString("base64");
};
