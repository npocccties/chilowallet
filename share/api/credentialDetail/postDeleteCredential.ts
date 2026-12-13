import { axiosClient } from "@/lib/axios";

import { api } from "..";


export const postDeleteCredential = async (badgeVcId: number) => {
  const apiPath = api.v1.credential.delete;
  const deleteVcId = badgeVcId.toString();

  await axiosClient.post(`${apiPath}/${deleteVcId}`);
};
