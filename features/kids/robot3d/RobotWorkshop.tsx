"use client";
/**
 * Mi robot (Kids): taller 3D del robot seguidor de línea, en dos modos.
 * - Paso a paso (primaria, por defecto): una sola cosa por hacer cada vez (una pieza, un grupo de
 *   cables, una prueba), con la etapa a la vista: Piezas → Cables → Pruebas → Pista. El cerebro es
 *   el Arduino UNO y la lista de pines queda para el adulto.
 * - Taller completo (avanzado): elegir placa, colocar piezas en cualquier orden, ver cada cable y
 *   correr cualquier prueba. El diseño de Ingeniería completo está en /proyectos.
 * Todo se controla con botones: la vista 3D es un apoyo visual, nunca el único camino.
 */
import Link from "next/link";
import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { LearningMascot } from "@/features/mascot/LearningMascot";
import {
  CONTROLLERS,
  type ControllerId,
} from "@/lib/builder/design";
import {
  BENCH_TESTS,
  PARTS,
  TEST_TITLES,
  WIRE_TITLES,
  adultNotes,
  canPlace,
  complete,
  connect,
  disconnect,
  guidedStage,
  isPlaced,
  missingFor,
  partInfo,
  place,
  remove,
  runTest,
  setController,
  WIRE_ORDER,
  WIRE_WHY,
  wireMissing,
  wiresOf,
  type PartId,
  type TestId,
  type TestResult,
} from "@/lib/robot3d/kids-assembly";
import { AVATAR_COLORS, useAvatarColor } from "../avatar";
import { RobotScene, type RobotSceneHandle, type ViewName } from "./RobotScene";
import { useBenchTests, useKidsRobot } from "./useKidsRobot";
import s from "./workshop.module.css";

const STAGES = WIRE_ORDER;
const TESTS = BENCH_TESTS;
const GUIDED_STEPS = [
  ["piezas", "Piezas"],
  ["cables", "Cables"],
  ["pruebas", "Pruebas"],
  ["listo", "Pista"],
] as const;
const names = (ids: readonly PartId[]) => ids.map((i) => partInfo(i).name.toLowerCase()).join(", ");

function subscribeMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function RobotWorkshop({ children }: { children?: ReactNode }) {
  const { robot, save, hydrated } = useKidsRobot();
  const color = useAvatarColor();
  const scene = useRef<RobotSceneHandle>(null);
  const [mode, setMode] = useState<"guiado" | "completo">("guiado");
  const { passed, pass } = useBenchTests();
  const [selected, setSelected] = useState<PartId | null>(null);
  const [results, setResults] = useState<Partial<Record<TestId, TestResult>>>({});
  const [no3d, setNo3d] = useState(false);
  const [announce, setAnnounce] = useState("");
  const reducedMotion = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce",
    () => true,
  );

  const guided = guidedStage(robot, passed);
  const guidedAt = GUIDED_STEPS.findIndex(([id]) => id === guided.stage);
  const placedCount = robot.placed.length;
  const ready = complete(robot);

  function update(r: typeof robot, message: string) {
    save(r);
    setResults({});
    setAnnounce(message);
  }

  function doPlace(id: PartId) {
    if (!canPlace(robot, id)) return;
    update(place(robot, id), `${partInfo(id).name} colocado.`);
    setSelected(id);
  }

  function doRemove(id: PartId) {
    const after = remove(robot, id);
    const also = robot.placed.filter((p) => p !== id && !after.placed.includes(p));
    update(after, `${partInfo(id).name} quitado${also.length ? `; también se quitó: ${names(also)}` : ""}.`);
    setSelected(null);
  }

  const label = `Tu robot en 3D: ${placedCount} de ${PARTS.length} piezas colocadas${robot.wired.length ? `; cables conectados: ${robot.wired.map((w) => WIRE_TITLES[w].toLowerCase()).join(", ")}` : ""}.${selected ? ` Seleccionada: ${partInfo(selected).name}.` : ""}`;

  return (
    <div className={s.page} data-route="kids">
      <header className={s.head}>
        <h1 className={s.title}>Mi robot</h1>
        <p className={s.lead}>Arma tu robot seguidor de línea pieza por pieza, conecta sus cables y pruébalo antes de llevarlo a la pista.</p>
      </header>

      <div className={s.layout}>
        <section className={s.stage} aria-label="Taller 3D">
          <div className={s.viewport}>
            {no3d ? (
              <p className={s.fallback}>
                Este navegador no puede mostrar la vista 3D. Puedes armar tu robot igual con la lista de piezas: cada paso funciona sin la vista.
              </p>
            ) : (
              <RobotScene
                ref={scene}
                robot={robot}
                ghost={mode === "guiado" && guided.stage === "piezas" ? guided.part : null}
                selected={selected}
                chassisColor={color.hex}
                reducedMotion={reducedMotion}
                onSelect={setSelected}
                onUnsupported={() => setNo3d(true)}
                label={label}
              />
            )}
            <p className={s.count} aria-hidden="true">
              {placedCount} de {PARTS.length} piezas
            </p>
          </div>
          {!no3d ? (
            <div className={s.viewBar} role="group" aria-label="Mover la vista">
              <button type="button" onClick={() => scene.current?.rotate(-Math.PI / 6)}>
                <Arrow dir="left" /> Girar
              </button>
              <button type="button" onClick={() => scene.current?.rotate(Math.PI / 6)}>
                Girar <Arrow dir="right" />
              </button>
              {(
                [
                  ["iso", "Normal"],
                  ["top", "Desde arriba"],
                  ["side", "De lado"],
                  ["front", "De frente"],
                ] as [ViewName, string][]
              ).map(([v, t]) => (
                <button key={v} type="button" onClick={() => scene.current?.view(v)}>
                  {t}
                </button>
              ))}
            </div>
          ) : null}
          <p className={s.hint}>Arrastra para girar, usa la rueda o pellizca para acercar. Toca una pieza para ver qué hace.</p>
          {selected && isPlaced(robot, selected) ? (
            <div className={s.selected} aria-live="polite">
              <p className={s.selectedName}>{partInfo(selected).name}</p>
              <p className={s.muted}>{partInfo(selected).technical}</p>
              <p>{partInfo(selected).role}</p>
              <button type="button" className={s.quiet} onClick={() => doRemove(selected)}>
                Quitar esta pieza
              </button>
            </div>
          ) : null}
        </section>

        <div className={s.panel}>
          <p className={s.srOnly} role="status" aria-live="polite">
            {announce}
          </p>

          <div role="radiogroup" aria-label="Cómo quieres armar" className={s.modes}>
            {(["guiado", "completo"] as const).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}>
                {m === "guiado" ? "Paso a paso" : "Taller completo"}
              </button>
            ))}
          </div>

          {mode === "guiado" ? (
            <section className={s.block} aria-labelledby="guia">
              <h2 id="guia" className={s.srOnly}>
                Arma tu robot paso a paso
              </h2>
              <ol className={s.stageStrip} aria-label="Etapas">
                {GUIDED_STEPS.map(([id, title], i) => (
                  <li key={id} data-state={i < guidedAt ? "done" : i === guidedAt ? "now" : undefined} aria-current={i === guidedAt ? "step" : undefined}>
                    {title}
                    {i < guidedAt ? <span className={s.srOnly}> (hecho)</span> : null}
                  </li>
                ))}
              </ol>
              {guided.stage === "piezas" ? (
                <div className={s.guide}>
                  <LearningMascot character="engel" context="mecanica" size={96} />
                  <div>
                    <p className={s.muted}>
                      Paso {guided.step} de {guided.of}
                    </p>
                    <p className={s.guideTitle}>{partInfo(guided.part).name}</p>
                    <p>{partInfo(guided.part).role}</p>
                    <p className={s.muted}>En la vista, la pieza amarilla transparente muestra dónde va.</p>
                    <button type="button" className={s.primary} onClick={() => doPlace(guided.part)}>
                      Colocar {partInfo(guided.part).name.toLowerCase()}
                    </button>
                  </div>
                </div>
              ) : guided.stage === "cables" ? (
                <div className={s.guide}>
                  <LearningMascot character="engel" context="electronica" size={96} />
                  <div>
                    <p className={s.muted}>
                      Cables {guided.step} de {guided.of}
                    </p>
                    <p className={s.guideTitle}>{WIRE_TITLES[guided.wire]}</p>
                    <p>{WIRE_WHY[guided.wire]}</p>
                    <p className={s.muted}>Con piezas reales, un adulto revisa cada cable antes de encender.</p>
                    <button type="button" className={s.primary} onClick={() => update(connect(robot, guided.wire), `${WIRE_TITLES[guided.wire]} conectados.`)}>
                      Conectar {WIRE_TITLES[guided.wire].toLowerCase()}
                    </button>
                  </div>
                </div>
              ) : guided.stage === "pruebas" ? (
                <div className={s.guide}>
                  <LearningMascot character="engel" context="pruebas" size={96} />
                  <div>
                    <p className={s.muted}>
                      Prueba {guided.step} de {guided.of}
                    </p>
                    <p className={s.guideTitle}>{TEST_TITLES[guided.test]}</p>
                    <button
                      type="button"
                      className={s.primary}
                      onClick={() => {
                        const r = runTest(robot, guided.test);
                        setResults({ [guided.test]: r });
                        if (r.ok) pass(guided.test);
                        setAnnounce(`${r.ok ? "Bien" : "Todavía no"}: ${r.message}`);
                      }}
                    >
                      Probar
                    </button>
                  </div>
                </div>
              ) : (
                <div className={s.guide}>
                  <LearningMascot character="engel" state="celebration" size={96} animated cycles={2} />
                  <div>
                    <p className={s.guideTitle}>¡Tu robot está listo!</p>
                    <p>Pasó todas las pruebas de mesa. Ahora veamos cómo sigue la línea.</p>
                    <Link href="/arena/kids" className={s.primary}>
                      Llevar mi robot a la pista
                    </Link>
                  </div>
                </div>
              )}
              {Object.entries(results).map(([t, r]) =>
                r ? (
                  <p key={t} className={s.result} data-ok={r.ok ? "true" : "false"} role="status">
                    <strong>{r.ok ? "Bien: " : "Todavía no: "}</strong>
                    {r.message} {r.fix ?? ""}
                  </p>
                ) : null,
              )}
            </section>
          ) : (
            <>
            <section className={s.block} aria-labelledby="cerebro">
              <h2 id="cerebro" className={s.h2}>
                Elige el cerebro
              </h2>
              <div role="radiogroup" aria-label="Placa controladora" className={s.choice}>
                {(Object.keys(CONTROLLERS) as ControllerId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={robot.controller === id}
                    className={s.choiceBtn}
                    onClick={() => update(setController(robot, id), `Cerebro: ${id === "arduino-uno-r3" ? "Arduino UNO" : "placa con ESP32"}. Los cables se desconectaron.`)}
                  >
                    <span className={s.choiceTitle}>{id === "arduino-uno-r3" ? "Arduino UNO" : "ESP32"}</span>
                    <span className={s.muted}>{id === "arduino-uno-r3" ? "5 V, pines con número" : "3,3 V, revisa el esquema de tu placa"}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className={s.block} aria-labelledby="piezas">
              <h2 id="piezas" className={s.h2}>
                Piezas
              </h2>
              <ul className={s.parts}>
                {PARTS.map((p) => {
                  const on = isPlaced(robot, p.id);
                  const miss = missingFor(robot, p.id);
                  return (
                    <li key={p.id} data-state={on ? "on" : miss.length ? "blocked" : "ready"}>
                      <span className={s.partName}>{p.name}</span>
                      <span className={s.partState}>{on ? "Colocada" : miss.length ? `Primero: ${names(miss)}` : "Lista para colocar"}</span>
                      {on ? (
                        <button type="button" className={s.quiet} onClick={() => doRemove(p.id)} aria-label={`Quitar ${p.name.toLowerCase()}`}>
                          Quitar
                        </button>
                      ) : (
                        <button type="button" className={s.secondary} disabled={miss.length > 0} onClick={() => doPlace(p.id)} aria-label={`Colocar ${p.name.toLowerCase()}`}>
                          Colocar
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className={s.block} aria-labelledby="cables">
              <h2 id="cables" className={s.h2}>
                Cables
              </h2>
              <ul className={s.wires}>
                {STAGES.map((st) => {
                  const on = robot.wired.includes(st);
                  const miss = wireMissing(robot, st);
                  return (
                    <li key={st} data-state={on ? "on" : undefined}>
                      <div className={s.wireRow}>
                        <span className={s.partName}>{WIRE_TITLES[st]}</span>
                        {on ? (
                          <button type="button" className={s.quiet} onClick={() => update(disconnect(robot, st), `${WIRE_TITLES[st]} desconectados.`)}>
                            Desconectar
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={s.secondary}
                            disabled={miss.length > 0}
                            onClick={() => update(connect(robot, st), `${WIRE_TITLES[st]} conectados.`)}
                            aria-describedby={miss.length ? `falta-${st}` : undefined}
                          >
                            Conectar
                          </button>
                        )}
                      </div>
                      {!on && miss.length ? (
                        <p id={`falta-${st}`} className={s.muted}>
                          Falta colocar: {names(miss)}.
                        </p>
                      ) : null}
                      <details className={s.wireList}>
                        <summary>Ver cada cable</summary>
                        <ul>
                          {wiresOf(robot, st).map((w, i) => (
                            <li key={i}>
                              {w.from} → {w.to}
                              {w.note ? <span className={s.muted}> ({w.note})</span> : null}
                            </li>
                          ))}
                        </ul>
                      </details>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className={s.block} aria-labelledby="pruebas">
              <h2 id="pruebas" className={s.h2}>
                Pruebas de mesa
              </h2>
              <p className={s.muted}>Revisan que cada pieza y cada cable estén en su lugar. Cómo se mueve el robot lo verás en la pista.</p>
              <ul className={s.tests}>
                {TESTS.map((t) => {
                  const r = results[t];
                  return (
                    <li key={t}>
                      <button type="button" className={s.testBtn} onClick={() => setResults((x) => ({ ...x, [t]: runTest(robot, t) }))}>
                        {TEST_TITLES[t]}
                      </button>
                      {r ? (
                        <p className={s.result} data-ok={r.ok ? "true" : "false"} role="status">
                          <strong>{r.ok ? "Bien: " : "Todavía no: "}</strong>
                          {r.message} {r.fix ?? ""}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              {ready ? (
                <Link href="/arena/kids" className={s.primary}>
                  Llevar mi robot a la pista
                </Link>
              ) : (
                <p className={s.muted}>Cuando tu robot pase «¿Está listo para la pista?», podrás llevarlo a la arena.</p>
              )}
            </section>
            </>
          )}

          <section className={s.block} aria-labelledby="color">
            <h2 id="color" className={s.h2}>
              Color del chasis
            </h2>
            <div role="radiogroup" aria-label="Color de tu robot" className={s.colors}>
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={color.id === c.id}
                  aria-label={c.label}
                  className={s.swatch}
                  style={{ background: c.value }}
                  onClick={() => color.set(c.id)}
                />
              ))}
            </div>
          </section>

          <details className={s.adult}>
            <summary>Para el adulto que acompaña</summary>
            <ul>
              <li>Este robot usa 6 pilas AA. No uses baterías LiPo, cautín, cortes ni fuentes de pared sin un adulto.</li>
              {adultNotes(robot).map((i, k) => (
                <li key={k}>
                  <strong>{i.title}.</strong> {i.detail}
                </li>
              ))}
              <li>
                El diseño completo, con lista de materiales y fuentes citadas, está en el <Link href="/proyectos">constructor de Ingeniería</Link>.
              </li>
            </ul>
          </details>
        </div>
      </div>
      {!hydrated ? <p className={s.muted}>Cargando tu robot…</p> : null}
      {children}
    </div>
  );
}

function Arrow({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d={dir === "left" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
