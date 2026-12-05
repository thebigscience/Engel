"use client";
/** Robot de Kids guardado en este navegador (sin datos personales). */
import { useMemo, useSyncExternalStore } from "react";
import { EMPTY_ROBOT, KIDS_BENCH_KEY, KIDS_ROBOT_KEY, readBenchTests, readKidsRobot, type KidsRobot, type TestId } from "@/lib/robot3d/kids-assembly";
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

/** Pruebas de mesa que ya pasaron (modo guiado): al volver no hay que repetirlas. */
export function useBenchTests(): { passed: TestId[]; pass: (t: TestId) => void } {
  const raw = useSyncExternalStore(
    subscribeStorage,
    () => readKey(KIDS_BENCH_KEY),
    () => null,
  );
  const passed = useMemo(() => {
    try {
      return readBenchTests(raw ? JSON.parse(raw) : null);
    } catch {
      return [];
    }
  }, [raw]);
  return {
    passed,
    pass: (t) => {
      if (passed.includes(t)) return;
      writeKey(KIDS_BENCH_KEY, JSON.stringify([...passed, t]));
      emitStorageChange();
    },
  };
}
