"use client";

import { createContext, useContext } from "react";

type FirstLoadValue = {
  finished: boolean;
};

export const FirstLoadContext = createContext<FirstLoadValue>({
  finished: true,
});

export function useFirstLoad() {
  return useContext(FirstLoadContext);
}
