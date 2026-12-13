import { axiosClient } from "@/lib/axios";

import { api } from "..";


export const postLogoutAction = async () => {
  const apiPath = api.v1.logout;

  await axiosClient.post(apiPath);
};
