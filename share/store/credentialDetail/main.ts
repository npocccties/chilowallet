import { atom, useAtomValue, useSetAtom } from "jotai";
import { useCallback } from "react";

import { postDeleteCredential } from "@/share/api/credentialDetail/postDeleteCredential";
import { VcDetailActions, VcDetailGetters } from "@/share/store/credentialDetail/types";
import { VcDetailData } from "@/types/api/credential/detail";

const defaultValue: VcDetailData | {} = {
  vcDetaildata: {},
};

const vcDetailState = atom<VcDetailData | {}>(defaultValue);

const useVcDetail = () => {
  return useAtomValue(vcDetailState);
};

export const vcDetailGetters: VcDetailGetters = {
  useVcDetail,
};

/**  credentialDetail の fetch */
const useSetVcDetail = () => {
  const setState = useSetAtom(vcDetailState);

  const setVcDetail = useCallback(
    async (vcDetailData: VcDetailData) => {
      setState(() => {
        if (!vcDetailData) {
          return defaultValue;
        }
        return vcDetailData;
      });
    },
    [setState],
  );

  return { setVcDetail };
};

/**  credential の delete */
const useDeleteCredential = () => {
  const setState = useSetAtom(vcDetailState);

  const deleteCredential = useCallback(
    async (badgeVcId: number) => {
      postDeleteCredential(badgeVcId);
      setState(defaultValue);
    },
    [setState],
  );

  return { deleteCredential };
};

export const vcDetailActions: VcDetailActions = {
  useSetVcDetail,
  useDeleteCredential,
};
