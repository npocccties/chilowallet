import { atom, useAtomValue, useSetAtom } from "jotai";
import { useCallback } from "react";

import { fetchBadgeListApi } from "@/share/api/badgeList/fetchBadgeListApi";
import { BadgeListActions, BadgeListGetters, BadgeListState } from "@/share/store/badgeList/types";
import { BadgeListReqestParam } from "@/types/api/badge";

const defaultState: BadgeListState = { badgeList: [] };

const badgeListState = atom<BadgeListState>(defaultState);

const useBadgeList = () => {
  return useAtomValue(badgeListState);
};

export const badgeListGetters: BadgeListGetters = {
  useBadgeList,
};

const useFetchBadgeList = () => {
  const setState = useSetAtom(badgeListState);

  const fetchBadgeList = useCallback(
    async (param: BadgeListReqestParam) => {
      const data = await fetchBadgeListApi(param);
      setState(() => {
        if (!data) {
          return defaultState;
        }
        const badgeList = data.badgeList.filter(badge => badge.vcConverted === false)
        return {...data, badgeList};
      });
    },
    [setState],
  );

  return { fetchBadgeList };
};

const useClearBadgeList = () => {
  const setState = useSetAtom(badgeListState);

  const clearBadgeList = useCallback(() => {
    setState(() => {
      return defaultState;
    });
  }, [setState]);

  return { clearBadgeList };
};

export const badgeListActions: BadgeListActions = {
  useFetchBadgeList,
  useClearBadgeList,
};
