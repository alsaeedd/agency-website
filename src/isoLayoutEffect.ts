import { useEffect, useLayoutEffect } from "react";

// useLayoutEffect in the browser, useEffect during SSR (scripts/prerender.mjs).
// Same behaviour on the client; silences React's "useLayoutEffect does nothing
// on the server" warning that the homepage prerender used to print.
export const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
