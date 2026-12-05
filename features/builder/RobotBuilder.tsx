"use client";
/**
 * Constructor de robots: elige piezas, revisa la compatibilidad (con la cita de cada dato),
 * y obtiene la lista de materiales, el cableado y la guía de pruebas por etapas.
 * La lógica vive en lib/builder; aquí solo se muestra y se guarda.
 */
import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import { StatusBadge } from "@/components/ui";
import { getComponent } from "@/content/components";
import {
  BATTERIES,
  COLOR_SENSOR_MAX,
  CONTROLLERS,
  LINE_SENSOR_OPTIONS,
  MOTOR_OHMS_MAX,
  MOTOR_OHMS_MIN,
  STAGE_TITLES,
  billOfMaterials,
  bomCsv,
  checkDesign,
  startCurrent,
  testStages,
  verdictOf,
  wiring,
  type BatteryId,
  type Cite,
  type ControllerId,
  type Issue,
  type LogicPower,
  type RobotDesign,
  type Severity,
  type StageId,
} from "@/lib/builder/design";
import {
  INITIAL_STATE,
  MAX_NAME,
  MAX_ROBOTS,
  activeRobot,
  addRobot,
  cleanName,
  createRobotStore,
  nextName,
  removeActive,
  selectRobot,
  updateActive,
  type RobotsState,
} from "@/lib/builder/robots";
import { RobotDiagram } from "./RobotDiagram";
import styles from "./builder.module.css";

const store = createRobotStore();
const fmt = (x: number, d = 2) => x.toLocaleString("es-MX", { maximumFractionDigits: d });

const LOGIC_POWER_LABELS: Record<LogicPower, string> = {
  "bateria-aparte": "Batería aparte para la placa",
  "bateria-motores": "La misma batería de los motores",
  usb: "Cable USB (pruebas en la mesa)",
};

const SEVERITY_TEXT: Record<Severity, string> = { error: "Error", aviso: "Aviso", dato: "Por revisar" };
const SEVERITY_TONE = { error: "danger", aviso: "warning", dato: "info" } as const;

export function RobotBuilder() {
  const state = useSyncExternalStore(store.subscribe, store.snapshot, () => INITIAL_STATE);
  const robot = activeRobot(state);
  const design = robot.design;
  const issues = checkDesign(design);
  const set = (next: RobotsState) => store.set(next);
  const setDesign = (change: Partial<RobotDesign>) => set(updateActive(state, { design: { ...design, ...change } }));

  return (
    <div className={styles.builder}>
      <RobotBar state={state} onChange={set} />
      {state.damaged ? (
        <p className={styles.notice} role="status">
          <Icon name="alert" size={18} />
          Parte de los robots guardados no se pudo leer y se descartó. Lo que ves es lo que se recuperó.
        </p>
      ) : null}

      <div className={styles.workspace}>
        <DesignForm design={design} onChange={setDesign} />
        <section className={styles.review} aria-labelledby="revision-titulo">
          <div className={styles.reviewHead}>
            <h2 id="revision-titulo" className={styles.h2}>
              Revisión
            </h2>
            <VerdictBadge issues={issues} />
          </div>
          <RobotDiagram design={design} issues={issues} />
          <IssueList issues={issues} />
        </section>
      </div>

      <Outputs key={robot.id} design={design} issues={issues} name={robot.name} testsDone={robot.testsDone} onTests={(testsDone) => set(updateActive(state, { testsDone }))} />
    </div>
  );
}

/* ------------------------------------------------------------------ Barra de robots */

function RobotBar({ state, onChange }: { state: RobotsState; onChange: (s: RobotsState) => void }) {
  const robot = activeRobot(state);
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const commitName = () => {
    if (draft !== null) {
      const name = cleanName(draft);
      if (name && name !== robot.name) onChange(updateActive(state, { name }));
      setDraft(null);
    }
  };
  const full = state.robots.length >= MAX_ROBOTS;

  return (
    <section className={styles.bar} aria-label="Robots guardados">
      <div className={styles.barFields}>
        <div className="field">
          <label htmlFor={`${id}-robot`}>Robot</label>
          <select
            id={`${id}-robot`}
            className="select"
            value={robot.id}
            onChange={(e) => {
              commitName();
              setConfirming(false);
              onChange(selectRobot(state, e.target.value));
            }}
          >
            {state.robots.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${id}-name`}>Nombre</label>
          <input
            id={`${id}-name`}
            className={styles.input}
            value={draft ?? robot.name}
            maxLength={MAX_NAME}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
          />
        </div>
      </div>
      <div className={styles.barActions}>
        <button
          type="button"
          className="btn btn--secondary"
          disabled={full}
          onClick={() => {
            commitName();
            setConfirming(false);
            onChange(addRobot(state, nextName(state)));
          }}
        >
          <Icon name="robot" size={16} />
          Nuevo robot
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => setConfirming(true)} aria-expanded={confirming}>
          Eliminar
        </button>
      </div>
      {full ? <p className={styles.barNote}>Llegaste al máximo de {MAX_ROBOTS} robots: elimina uno para crear otro.</p> : null}
      {confirming ? (
        <div className={styles.confirm} role="group" aria-label="Confirmar eliminación">
          <p>
            ¿Eliminar «{robot.name}»? Se borra de este navegador y no se puede deshacer.
          </p>
          <div className={styles.confirmActions}>
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => {
                setConfirming(false);
                setDraft(null);
                onChange(removeActive(state));
              }}
            >
              Eliminar robot
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => setConfirming(false)}>
              Cancelar
            </button>
          </div>
        </div>
      ) : null}
      <p className={styles.barNote}>
        Se guarda solo en este navegador{store.persisted() ? "" : ": el almacenamiento está bloqueado, así que se perderá al cerrar la pestaña"}.
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------ Formulario */

function DesignForm({ design, onChange }: { design: RobotDesign; onChange: (c: Partial<RobotDesign>) => void }) {
  const id = useId();
  const uno = design.controller === "arduino-uno-r3";
  const [ohmsDraft, setOhmsDraft] = useState<string | null>(null);
  const ohmsText = ohmsDraft ?? String(design.motorOhms);
  const ohmsValue = Number(ohmsText.replace(",", "."));
  const ohmsValid = ohmsText.trim() !== "" && Number.isFinite(ohmsValue) && ohmsValue >= MOTOR_OHMS_MIN && ohmsValue <= MOTOR_OHMS_MAX;

  return (
    <form className={styles.form} aria-label="Piezas del robot" onSubmit={(e) => e.preventDefault()}>
      <fieldset className={styles.group}>
        <legend>Placa y driver</legend>
        <Field id={`${id}-ctrl`} label="Placa">
          <select id={`${id}-ctrl`} className="select" value={design.controller} onChange={(e) => onChange({ controller: e.target.value as ControllerId })}>
            {Object.values(CONTROLLERS).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} (lógica a {fmt(c.logicVolts, 1)} V)
              </option>
            ))}
          </select>
        </Field>
        <Field id={`${id}-drv`} label="Driver de motores">
          <select id={`${id}-drv`} className="select" value={design.driver} onChange={(e) => onChange({ driver: e.target.value as RobotDesign["driver"] })}>
            <option value="tb6612fng">TB6612FNG</option>
            <option value="ninguno">Ninguno: motores directo a la placa</option>
          </select>
        </Field>
        {design.driver === "tb6612fng" ? (
          <fieldset className={styles.radios}>
            <legend>Lógica del driver (Vcc)</legend>
            {(["5", "3.3"] as const).map((vcc) => (
              <label key={vcc} className={styles.check}>
                <input type="radio" name={`${id}-vcc`} checked={design.driverVcc === vcc} onChange={() => onChange({ driverVcc: vcc })} />
                {vcc} V
              </label>
            ))}
          </fieldset>
        ) : null}
      </fieldset>

      <fieldset className={styles.group}>
        <legend>Energía</legend>
        <Field id={`${id}-bat`} label="Batería de motores">
          <select id={`${id}-bat`} className="select" value={design.battery} onChange={(e) => onChange({ battery: e.target.value as BatteryId })}>
            {Object.values(BATTERIES).map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}: {fmt(b.nominal, 1)} V{b.chemistry === "lipo" ? `, ${fmt(b.full, 1)} V llena` : ""}
              </option>
            ))}
          </select>
        </Field>
        <p className={styles.hint}>
          Voltajes típicos por celda de cada química (alcalina 1.5 V; LiPo 3.7 V nominal y 4.2 V llena), no de un producto. Confirma en la etiqueta
          de tu batería.
        </p>
        <Field id={`${id}-logic`} label="Alimentación de la placa">
          <select id={`${id}-logic`} className="select" value={design.logicPower} onChange={(e) => onChange({ logicPower: e.target.value as LogicPower })}>
            {(Object.keys(LOGIC_POWER_LABELS) as LogicPower[]).map((k) => (
              <option key={k} value={k}>
                {LOGIC_POWER_LABELS[k]}
              </option>
            ))}
          </select>
        </Field>
      </fieldset>

      <fieldset className={styles.group}>
        <legend>Motores</legend>
        <div className="field">
          <label htmlFor={`${id}-ohms`}>Resistencia del bobinado (Ω)</label>
          <input
            id={`${id}-ohms`}
            className={styles.input}
            inputMode="decimal"
            value={ohmsText}
            aria-invalid={!ohmsValid}
            aria-describedby={`${id}-ohms-hint`}
            onChange={(e) => {
              setOhmsDraft(e.target.value);
              const n = Number(e.target.value.replace(",", "."));
              if (e.target.value.trim() !== "" && Number.isFinite(n) && n >= MOTOR_OHMS_MIN && n <= MOTOR_OHMS_MAX) onChange({ motorOhms: n });
            }}
            onBlur={() => setOhmsDraft(null)}
          />
        </div>
        <p id={`${id}-ohms-hint`} className={ohmsValid ? styles.hint : styles.fieldError}>
          {ohmsValid
            ? "Dato de ejemplo: mide la de tu motor con el multímetro, con el motor detenido."
            : `Escribe un valor entre ${MOTOR_OHMS_MIN} y ${MOTOR_OHMS_MAX} Ω. Se sigue usando ${fmt(design.motorOhms)} Ω.`}
        </p>
        {design.driver === "tb6612fng" ? (
          <p className={styles.readout}>
            Arranque con la batería llena: <strong>{fmt(startCurrent(design))} A</strong> por motor
          </p>
        ) : null}
      </fieldset>

      <fieldset className={styles.group}>
        <legend>Sensores</legend>
        <Field id={`${id}-line`} label="Sensores de línea TCRT5000">
          <select id={`${id}-line`} className="select" value={design.lineSensors} onChange={(e) => onChange({ lineSensors: Number(e.target.value) })}>
            {LINE_SENSOR_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </Field>
        <Field id={`${id}-color`} label="Sensores de color TCS34725">
          <select id={`${id}-color`} className="select" value={design.colorSensors} onChange={(e) => onChange({ colorSensors: Number(e.target.value) })}>
            {Array.from({ length: COLOR_SENSOR_MAX + 1 }, (_, n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </Field>
        {design.colorSensors > 0 && uno ? (
          <label className={styles.check}>
            <input type="checkbox" checked={design.colorModuleAdapted} onChange={(e) => onChange({ colorModuleAdapted: e.target.checked })} />
            Revisé que mi módulo de color trae regulador de 3.3 V y adaptación de nivel en I²C
          </label>
        ) : null}
        <label className={styles.check}>
          <input type="checkbox" checked={design.ultrasonic} onChange={(e) => onChange({ ultrasonic: e.target.checked })} />
          Sensor ultrasónico HC-SR04 al frente
        </label>
        {design.ultrasonic && !uno ? (
          <label className={styles.check}>
            <input type="checkbox" checked={design.echoDivider} onChange={(e) => onChange({ echoDivider: e.target.checked })} />
            Divisor de voltaje en Echo
          </label>
        ) : null}
      </fieldset>
      <p className={styles.hint}>El constructor revisa compatibilidad eléctrica con las hojas de datos; no revisa reglamentos de competencia.</p>
    </form>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ Revisión */

function VerdictBadge({ issues }: { issues: readonly Issue[] }) {
  const verdict = verdictOf(issues);
  const errors = issues.filter((i) => i.severity === "error").length;
  const warnings = issues.filter((i) => i.severity === "aviso").length;
  return (
    <span role="status" aria-live="polite">
      {verdict === "listo" ? (
        <StatusBadge tone="success">Listo para armar</StatusBadge>
      ) : verdict === "con-avisos" ? (
        <StatusBadge tone="warning">{warnings === 1 ? "1 aviso" : `${warnings} avisos`}</StatusBadge>
      ) : (
        <StatusBadge tone="danger">{errors === 1 ? "1 error" : `${errors} errores`}</StatusBadge>
      )}
    </span>
  );
}

function CiteLinks({ cites }: { cites: readonly Cite[] }) {
  if (cites.length === 0) return null;
  return (
    <p className={styles.cites}>
      Dato de:{" "}
      {cites.map((c, i) => (
        <span key={`${c.component}-${c.spec}`}>
          {i > 0 ? "; " : ""}
          <Link href={`/biblioteca/${c.component}`}>
            ficha {getComponent(c.component)?.name ?? c.component}, «{c.spec}»
          </Link>
        </span>
      ))}
    </p>
  );
}

function IssueList({ issues }: { issues: readonly Issue[] }) {
  if (issues.length === 0) {
    return (
      <p className={styles.allClear}>
        <Icon name="check-circle" size={18} />
        Las piezas son compatibles entre sí según sus hojas de datos. Sigue con el cableado y las pruebas por etapas.
      </p>
    );
  }
  return (
    <ul className={styles.issues} aria-label="Resultados de la revisión">
      {issues.map((issue) => (
        <li key={issue.id} className={styles.issue} data-severity={issue.severity}>
          <div className={styles.issueHead}>
            <StatusBadge tone={SEVERITY_TONE[issue.severity]}>{SEVERITY_TEXT[issue.severity]}</StatusBadge>
            <h3 className={styles.issueTitle}>{issue.title}</h3>
          </div>
          <p>{issue.detail}</p>
          <CiteLinks cites={issue.cites} />
          {issue.link ? (
            <p className={styles.issueLink}>
              <Link href={issue.link.href}>{issue.link.label}</Link>
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ Materiales, cableado y pruebas */

type TabId = "materiales" | "cableado" | "pruebas";
const TABS: { id: TabId; label: string }[] = [
  { id: "materiales", label: "Materiales" },
  { id: "cableado", label: "Cableado" },
  { id: "pruebas", label: "Pruebas por etapas" },
];

function Outputs({
  design,
  issues,
  name,
  testsDone,
  onTests,
}: {
  design: RobotDesign;
  issues: readonly Issue[];
  name: string;
  testsDone: StageId[];
  onTests: (done: StageId[]) => void;
}) {
  const id = useId();
  const [tab, setTab] = useState<TabId>("materiales");
  const refs = useRef<Record<TabId, HTMLButtonElement | null>>({ materiales: null, cableado: null, pruebas: null });
  const [focusTab, setFocusTab] = useState<TabId | null>(null);
  useEffect(() => {
    if (focusTab) refs.current[focusTab]?.focus();
  }, [focusTab]);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const go = (j: number) => {
      const next = TABS[(j + TABS.length) % TABS.length]!.id;
      setTab(next);
      setFocusTab(next);
    };
    if (e.key === "ArrowRight") go(i + 1);
    else if (e.key === "ArrowLeft") go(i - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(TABS.length - 1);
    else return;
    e.preventDefault();
  };

  return (
    <section className={styles.outputs} aria-label="Materiales, cableado y pruebas">
      <div role="tablist" aria-label="Qué mostrar" className={`tabs ${styles.tabRow}`}>
        {TABS.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[t.id] = el;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`${id}-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            className="tabs__item"
            onClick={() => setTab(t.id)}
            onKeyDown={onKey}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-panel-${tab}`} aria-labelledby={`${id}-tab-${tab}`} className={styles.panel}>
        {tab === "materiales" ? <BomPanel design={design} name={name} /> : null}
        {tab === "cableado" ? <WiringPanel design={design} /> : null}
        {tab === "pruebas" ? <TestsPanel design={design} issues={issues} done={testsDone} onChange={onTests} /> : null}
      </div>
    </section>
  );
}

function slug(text: string): string {
  return (
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "robot"
  );
}

function BomPanel({ design, name }: { design: RobotDesign; name: string }) {
  const rows = billOfMaterials(design);
  const download = () => {
    // BOM UTF-8 para que las hojas de cálculo lean bien los acentos.
    const blob = new Blob(["﻿", bomCsv(rows)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug(name)}-materiales.csv`;
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };
  return (
    <>
      <div className={styles.panelHead}>
        <p className={styles.panelLead}>Sin precios ni marcas: elige proveedor y modelo con tu coach y revisa su hoja de datos.</p>
        <button type="button" className="btn btn--secondary" onClick={download}>
          <Icon name="table" size={16} />
          Descargar lista (CSV)
        </button>
      </div>
      <div className="table-scroll">
        <table className="data-table">
          <caption className="visually-hidden">Lista de materiales</caption>
          <thead>
            <tr>
              <th scope="col">Cant.</th>
              <th scope="col">Pieza</th>
              <th scope="col">Para qué</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.item}>
                <td className={styles.qty}>{r.qty}</td>
                <th scope="row">{r.library ? <Link href={`/biblioteca/${r.library}`}>{r.item}</Link> : r.item}</th>
                <td>{r.purpose}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function WiringPanel({ design }: { design: RobotDesign }) {
  const rows = wiring(design);
  const stages = [...new Set(rows.map((r) => r.stage))];
  return (
    <>
      <p className={styles.panelLead}>
        {design.controller === "arduino-uno-r3"
          ? "Pines del UNO elegidos para no usar D0 y D1 (puerto serie) y con PWMA y PWMB en pines con PWM."
          : "Con el ESP32 los pines dependen de tu placa de desarrollo: usa su esquema y evita GPIO34–GPIO39 para salidas."}{" "}
        Cablea con todo apagado.
      </p>
      {stages.map((stage) => (
        <div key={stage} className={styles.wireGroup}>
          <h3 className={styles.h3}>{STAGE_TITLES[stage]}</h3>
          <div className="table-scroll">
            <table className={`data-table ${styles.wireTable}`}>
              <thead>
                <tr>
                  <th scope="col">Desde</th>
                  <th scope="col">Hasta</th>
                  <th scope="col">Nota</th>
                </tr>
              </thead>
              <tbody>
                {rows
                  .filter((r) => r.stage === stage)
                  .map((r) => (
                    <tr key={`${r.from}-${r.to}`}>
                      <td>{r.from}</td>
                      <td>{r.to}</td>
                      <td className={styles.note}>{r.note ?? ""}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </>
  );
}

function TestsPanel({
  design,
  issues,
  done,
  onChange,
}: {
  design: RobotDesign;
  issues: readonly Issue[];
  done: StageId[];
  onChange: (d: StageId[]) => void;
}) {
  const stages = testStages(design);
  const blocked = issues.some((i) => i.severity === "error");
  const count = stages.filter((s) => done.includes(s.id)).length;
  return (
    <>
      <div className={styles.progressRow}>
        <p className={styles.panelLead}>
          <strong>
            {count} de {stages.length}
          </strong>{" "}
          etapas probadas en el robot físico
        </p>
        <progress className={styles.progress} max={stages.length} value={count} aria-label="Etapas probadas" />
      </div>
      {blocked ? (
        <p className={styles.notice}>
          <Icon name="alert" size={18} />
          Corrige los errores de la revisión antes de armar: marcar etapas se habilita cuando el diseño no tiene errores.
        </p>
      ) : (
        <p className={styles.panelLead}>
          Arma y prueba una etapa a la vez, con supervisión de un adulto. Las baterías LiPo se cargan con su cargador y nunca sin vigilancia.
        </p>
      )}
      <ol className={styles.stages}>
        {stages.map((s, i) => (
          <li key={s.id} className={styles.stage}>
            <h3 className={styles.h3}>
              <span className={styles.stageNum}>{i + 1}</span>
              {s.title}
            </h3>
            <ol className={styles.steps}>
              {s.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p>
              <strong>Resultado esperado:</strong> {s.expect}
            </p>
            <CiteLinks cites={s.cites} />
            {s.links.length ? (
              <p className={styles.issueLink}>
                {s.links.map((l, j) => (
                  <span key={l.href}>
                    {j > 0 ? " · " : ""}
                    <Link href={l.href}>{l.label}</Link>
                  </span>
                ))}
              </p>
            ) : null}
            <label className={styles.check}>
              <input
                type="checkbox"
                disabled={blocked}
                checked={done.includes(s.id)}
                onChange={(e) => onChange(e.target.checked ? [...done, s.id] : done.filter((x) => x !== s.id))}
              />
              Probada: {s.title.toLowerCase()}
            </label>
          </li>
        ))}
      </ol>
    </>
  );
}
