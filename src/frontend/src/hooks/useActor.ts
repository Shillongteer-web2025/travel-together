/**
 * Custom useActor hook — wraps core-infrastructure useActor with the backend factory.
 * Pages import from "../hooks/useActor" and call useActor() with no arguments.
 */
import { useActor as _useActor } from "@caffeineai/core-infrastructure";
import { createActor } from "../backend";
import type { Backend } from "../backend";

export function useActor(): { actor: Backend | null; isFetching: boolean } {
  return _useActor(createActor) as {
    actor: Backend | null;
    isFetching: boolean;
  };
}
