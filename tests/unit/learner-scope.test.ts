import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_LEARNER,
  INITIAL_REGISTRY,
  LEARNERS_KEY,
  isScopedKey,
  logicalKey,
  newLearner,
  ownerOf,
  parseRegistry,
  physicalKeysOf,
  scopeKey,
} from "@/lib/learner-scope";
import { LAB_STORE, LAB_STORE_V1, migrateV1, parseLabStore, restoreEntry, withEntry } from "@/lib/lessons/lab-store";
import { addLearner, removeLearner, setAccount, switchLearner } from "@/lib/learners";
import { listKeys, readKey, resetStorageForTests, writeKey } from "@/lib/storage";

/**
 * SCA-14: dos alumnos que comparten navegador no comparten avance, laboratorios ni evidencias.
 */
beforeEach(() => {
  localStorage.clear();
  resetStorageForTests();
});

describe("alcance por alumno: reglas puras", () => {
  it("solo los datos del alumno llevan alcance; los del dispositivo no", () => {
    expect(isScopedKey("robotics-academy:lesson:v2:kids-ruedas")).toBe(true);
    expect(isScopedKey("robotics-academy:events:v1")).toBe(true);
    expect(isScopedKey(LAB_STORE)).toBe(true);
    expect(isScopedKey("robotics-academy:experience:v1")).toBe(false);
    expect(isScopedKey("robotics-academy:prefs:v1")).toBe(false);
    expect(isScopedKey(LEARNERS_KEY)).toBe(false);
  });

  it("el perfil principal conserva las claves anteriores, sin migración", () => {
    expect(scopeKey("robotics-academy:events:v1", DEFAULT_LEARNER)).toBe("robotics-academy:events:v1");
    expect(scopeKey("robotics-academy:events:v1", "l-abc")).toBe("robotics-academy:events:v1@l-abc");
    expect(scopeKey("robotics-academy:prefs:v1", "l-abc")).toBe("robotics-academy:prefs:v1");
  });

  it("una clave física solo es visible para su dueño", () => {
    const k = "robotics-academy:events:v1@l-abc";
    expect(logicalKey(k, "l-abc")).toBe("robotics-academy:events:v1");
    expect(logicalKey(k, "l-xyz")).toBeNull();
    expect(logicalKey(k, DEFAULT_LEARNER)).toBeNull();
    expect(logicalKey("robotics-academy:events:v1", "l-abc")).toBeNull();
    expect(logicalKey("robotics-academy:events:v1", DEFAULT_LEARNER)).toBe("robotics-academy:events:v1");
    expect(physicalKeysOf([k, "robotics-academy:events:v1", "robotics-academy:prefs:v1"], "l-abc")).toEqual([k]);
  });

  it("un registro dañado vuelve al perfil principal; la cuenta manda sobre el perfil local", () => {
    expect(parseRegistry("{no es json")).toEqual(INITIAL_REGISTRY);
    expect(parseRegistry(JSON.stringify({ active: "l-fantasma", learners: [] })).active).toBe(DEFAULT_LEARNER);
    const reg = parseRegistry(JSON.stringify({ active: DEFAULT_LEARNER, learners: [], account: "0f8fad5b-d9cb-469f-a165-70867728950e" }));
    expect(ownerOf(reg)).toBe("acct-0f8fad5b-d9cb-469f-a165-70867728950e");
    expect(parseRegistry(JSON.stringify({ account: "../../x" })).account).toBeNull();
  });

  it("los alias no son datos personales y no se repiten", () => {
    let reg = INITIAL_REGISTRY;
    const seen = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const l = newLearner(reg);
      expect(l.alias).toMatch(/^[A-ZÁÉÍÓÚa-záéíóúñ]+ [a-záéíóú]+( \d+)?$/);
      expect(seen.has(l.alias)).toBe(false);
      seen.add(l.alias);
      reg = { ...reg, learners: [...reg.learners, l] };
    }
  });
});

describe("alcance por alumno: dos alumnos en el mismo navegador", () => {
  it("el avance escrito por un alumno no se lee desde otro", () => {
    writeKey("robotics-academy:lesson:v2:kids-ruedas", "avance-de-principal");
    const ana = addLearner().active;
    expect(readKey("robotics-academy:lesson:v2:kids-ruedas")).toBeNull();
    writeKey("robotics-academy:lesson:v2:kids-ruedas", "avance-de-ana");
    expect(listKeys("robotics-academy:lesson:")).toEqual(["robotics-academy:lesson:v2:kids-ruedas"]);
    switchLearner(DEFAULT_LEARNER);
    expect(readKey("robotics-academy:lesson:v2:kids-ruedas")).toBe("avance-de-principal");
    switchLearner(ana);
    expect(readKey("robotics-academy:lesson:v2:kids-ruedas")).toBe("avance-de-ana");
  });

  it("las preferencias del dispositivo sí se comparten", () => {
    writeKey("robotics-academy:prefs:v1", "{\"motion\":\"reducido\"}");
    addLearner();
    expect(readKey("robotics-academy:prefs:v1")).toBe("{\"motion\":\"reducido\"}");
  });

  it("borrar un perfil elimina todos sus datos y ninguno de los demás", () => {
    writeKey("robotics-academy:events:v1", "principal");
    const id = addLearner().active;
    writeKey("robotics-academy:events:v1", "otro");
    writeKey(LAB_STORE, "{}");
    expect(removeLearner(id)).toBe(2);
    expect(Object.keys(localStorage).filter((k) => k.includes(`@${id}`))).toEqual([]);
    expect(readKey("robotics-academy:events:v1")).toBe("principal");
    expect(removeLearner(DEFAULT_LEARNER)).toBe(0);
  });

  it("una cuenta con sesión tiene su espacio y al cerrar sesión se vuelve al perfil local", () => {
    writeKey("robotics-academy:events:v1", "local");
    expect(setAccount("0f8fad5b-d9cb-469f-a165-70867728950e")).toBe(true);
    expect(readKey("robotics-academy:events:v1")).toBeNull();
    writeKey("robotics-academy:events:v1", "cuenta-a");
    expect(setAccount("6ba7b810-9dad-11d1-80b4-00c04fd430c8")).toBe(true);
    expect(readKey("robotics-academy:events:v1")).toBeNull();
    expect(setAccount(null)).toBe(true);
    expect(readKey("robotics-academy:events:v1")).toBe("local");
    expect(setAccount(null)).toBe(false);
  });
});

describe("almacén de laboratorios v2", () => {
  it("restaura solo con el mismo modelo y la misma versión mayor", () => {
    const s = withEntry({}, "eng-pid/i-1", "pid", 1, { kp: 2, ki: 0.5 });
    expect(restoreEntry(s, "eng-pid/i-1", "pid", 1, ["kp", "ki"])).toEqual({ kp: 2, ki: 0.5 });
    expect(restoreEntry(s, "eng-pid/i-1", "ohm", 1, ["kp", "ki"])).toBeNull();
    expect(restoreEntry(s, "eng-pid/i-1", "pid", 2, ["kp", "ki"])).toBeNull();
    expect(restoreEntry(s, "eng-pid/i-1", "pid", 1, ["kd"])).toBeNull();
    expect(restoreEntry(s, "otra/i-1", "pid", 1, ["kp"])).toBeNull();
  });

  it("migra v1 sin perder lo que ya hay en v2 y descarta valores no numéricos", () => {
    const v1 = JSON.stringify({ "a/i": { x: 1, y: "no" }, "b/i": { z: 3 }, "c/i": null });
    const v2 = withEntry({}, "b/i", "m", 1, { z: 9 });
    const out = migrateV1(v1, v2);
    expect(out["a/i"]).toMatchObject({ model: null, major: null, values: { x: 1 } });
    expect(out["b/i"]!.values).toEqual({ z: 9 });
    expect(out["c/i"]).toBeUndefined();
    expect(migrateV1("{roto", v2)).toEqual(v2);
  });

  it("datos dañados no rompen la lectura", () => {
    expect(parseLabStore("{roto")).toEqual({});
    expect(parseLabStore(JSON.stringify({ k: { values: { a: "x" } } }))).toEqual({ k: { model: null, major: null, values: {}, savedAt: "" } });
  });

  it("el laboratorio de un alumno no aparece en el de otro", () => {
    writeKey(LAB_STORE, JSON.stringify(withEntry({}, "l/i", "pid", 1, { kp: 7 })));
    addLearner();
    expect(parseLabStore(readKey(LAB_STORE))).toEqual({});
    expect(localStorage.getItem(LAB_STORE_V1)).toBeNull();
  });
});
