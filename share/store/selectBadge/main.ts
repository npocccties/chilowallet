import { atom, useAtomValue, useSetAtom } from "jotai";
import { useCallback } from "react";

import { SelectBadgeState, SelectBadgeGetters, SelectBadgeActions } from "./types";


const defaultState = {
  email: "",
  uniquehash: "",
  lmsId: 0,
  lmsName: "",
};

const selectBadgeState = atom<SelectBadgeState>(defaultState);

const useSelectBadgeData = () => {
  return useAtomValue(selectBadgeState);
};

export const selectBadgeGetters: SelectBadgeGetters = {
  useSelectBadgeData,
};

const useSelectBadge = () => {
  const setState = useSetAtom(selectBadgeState);

  const setSelectBadge = useCallback(
    (params: SelectBadgeState) => {
      const { email, uniquehash, lmsId, lmsName } = params;
      setState(() => {
        return {
          email: email,
          uniquehash: uniquehash,
          lmsId: lmsId,
          lmsName: lmsName,
        };
      });
    },
    [setState],
  );

  const clearSelectBadge = useCallback(() => {
    setState(() => {
      return defaultState;
    });
  }, [setState]);

  return { setSelectBadge, clearSelectBadge };
};

export const selectBadgeActions: SelectBadgeActions = {
  useSelectBadge,
};
