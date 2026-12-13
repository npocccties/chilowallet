import { atom, useAtomValue, useSetAtom } from "jotai";
import { useCallback } from "react";


import { fetchBadgeMetaDataApi } from "@/share/api/badgeMetaData/fetchBadgeMetaDataApi";
import { BadgeMetaDataReqestParam } from "@/types/api/badge";

import { BadgeMetaDataGetters, BadgeMetaDataState, BadgeMetaDataActions } from "./types";

// 初期値が undefined だと、jotai の型が読み取り専用の atom を選ぶので、型を明示する
const badgeMetaDataState = atom<BadgeMetaDataState>(undefined as BadgeMetaDataState);

const useBadgeMetaData = () => {
  return useAtomValue(badgeMetaDataState);
};

export const badgeMetadataGetters: BadgeMetaDataGetters = {
  useBadgeMetaData,
};

const useFetchBadgeMetaData = () => {
  const setState = useSetAtom(badgeMetaDataState);

  const fetchBadgeMetaData = useCallback(
    async (params: BadgeMetaDataReqestParam) => {
      const { uniquehash, lmsUrl } = params;
      const { data } = await fetchBadgeMetaDataApi({ uniquehash, lmsUrl });

      setState(() => {
        return data;
      });
    },
    [setState],
  );

  return { fetchBadgeMetaData };
};

export const badgeMetaDataActions: BadgeMetaDataActions = {
  useFetchBadgeMetaData,
};
