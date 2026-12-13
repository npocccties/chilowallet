import { axiosClient } from "@/lib/axios";

import { api } from "..";


export const postNewWallet = async () => {
  const apiPath = api.v1.entry;

  await axiosClient.post(apiPath);
};
