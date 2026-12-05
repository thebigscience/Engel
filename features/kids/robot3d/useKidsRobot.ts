"use client";
/** Robot de Kids guardado en este navegador (sin datos personales). */
import { useMemo, useSyncExternalStore } from "react";
import { EMPTY_ROBOT, KIDS_ROBOT_KEY, readKidsRobot, type KidsRobot } from "@/lib/robot3d/kids-assembly";
import { emitStorageChange, readKey, subscribeStorage, writeKey } from "@/lib/storage";

function parse(raw: string | null): KidsRobot {
  if (!raw) return EMPTY_ROBOT;
  try {
    return readKidsRobot(JSON.parse(raw)) ?? EMPTY_ROBOT;
  } catch {
    return EMPTY_ROBOT;
  }
}

export function useKidsRobot(): { robot: KidsRobot; save: (r: KidsRobot) => void; hydrated: boolean } {
  const raw = useSyncExternalStore(
    subscribeStorage,
    () => readKey(KIDS_ROBOT_KEY),
    () => undefined as unknown as string | null,
  );
  const hydrated = raw !== undefined;
  const robot = useMemo(() => parse(hydrated ? raw : null), [raw, hydrated]);
  return {
    robot,
    hydrated,
    save: (r) => {
      writeKey(KIDS_ROBOT_KEY, JSON.stringify(r));
      emitStorageChange();
    },
  };
}
