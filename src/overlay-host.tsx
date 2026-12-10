'use client';
import { createContext, useContext } from 'react';

export const OverlayHost = createContext<HTMLElement | null | undefined>(undefined);

export function useOverlayContainer(explicit?: HTMLElement | null) {
  const host = useContext(OverlayHost);
  return explicit ?? host;
}
