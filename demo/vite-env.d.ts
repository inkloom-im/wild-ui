/// <reference types="vite/client" />

declare module 'virtual:wild-directory' {
  export type DirectoryEntry = {
    name: string; kind: string; id: string; group: string; zh: string; en: string;
    deprecated?: string | boolean;
  };
  export const directory: DirectoryEntry[];
  export const groups: string[];
}
