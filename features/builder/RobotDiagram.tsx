/**
 * Vista superior esquemática del robot: cada módulo del diseño en su lugar, marcado si tiene un
 * error (!) o un aviso (?). El frente queda arriba. No es un plano a escala.
 */
import { BATTERIES, CONTROLLERS, type Issue, type ModuleId, type RobotDesign, type Severity } from "@/lib/builder/design";
import styles from "./builder.module.css";

const MODULE_LABELS: Record<ModuleId, string> = {
  controlador: "placa",
  driver: "driver",
  bateria: "batería",
  motores: "motores",
  linea: "sensores de línea",
  color: "sensores de color",
  ultrasonico: "sensor ultrasónico",
};

function worst(issues: readonly Issue[], module: ModuleId): Severity | null {
  const mine = issues.filter((i) => i.module === module);
  if (mine.some((i) => i.severity === "error")) return "error";
  if (mine.some((i) => i.severity === "aviso")) return "aviso";
  return null;
}

function Box({
  x,
  y,
  w,
  h,
  label,
  state,
  dashed,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  state: Severity | null;
  dashed?: boolean;
}) {
  const cls = [styles.module, state === "error" ? styles.moduleError : state === "aviso" ? styles.moduleWarn : "", dashed ? styles.moduleDashed : ""].join(" ");
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={5} className={cls} />
      <text x={x + w / 2} y={y + h / 2 + 3.5} textAnchor="middle" className={styles.moduleText}>
        {label}
      </text>
      {state ? (
        <g aria-hidden="true">
          <circle cx={x + w - 2} cy={y + 2} r={7} className={state === "error" ? styles.markError : styles.markWarn} />
          <text x={x + w - 2} y={y + 5.5} textAnchor="middle" className={styles.markText}>
            {state === "error" ? "!" : "?"}
          </text>
        </g>
      ) : null}
    </g>
  );
}

export function RobotDiagram({ design, issues }: { design: RobotDesign; issues: readonly Issue[] }) {
  const ctrl = CONTROLLERS[design.controller];
  const flagged = (Object.keys(MODULE_LABELS) as ModuleId[]).filter((m) => worst(issues, m) !== null);
  const description =
    `Vista superior con el frente arriba: ${ctrl.name}, ` +
    `${design.driver === "tb6612fng" ? "driver TB6612FNG" : "sin driver"}, ${BATTERIES[design.battery].label}, dos motores, ` +
    `${design.lineSensors} sensores de línea, ${design.colorSensors} de color${design.ultrasonic ? " y un ultrasónico al frente" : ""}. ` +
    (flagged.length ? `Marcados: ${flagged.map((m) => MODULE_LABELS[m]).join(", ")}.` : "Ningún módulo marcado.");

  const barX = 52;
  const barW = 156;
  const dots = Array.from({ length: design.lineSensors }, (_, i) =>
    design.lineSensors === 1 ? barX + barW / 2 : barX + 12 + (i * (barW - 24)) / (design.lineSensors - 1),
  );
  const colorX = design.colorSensors === 1 ? [122] : design.colorSensors === 2 ? [64, 180] : [];

  return (
    <figure className={styles.diagram}>
      <svg viewBox="0 0 260 312" role="img" aria-labelledby="robot-diagram-title robot-diagram-desc" className={styles.diagramSvg}>
        <title id="robot-diagram-title">Vista superior del robot</title>
        <desc id="robot-diagram-desc">{description}</desc>
        <text x={130} y={12} textAnchor="middle" className={styles.front}>
          frente
        </text>
        <rect x={40} y={40} width={180} height={244} rx={18} className={styles.chassis} />

        {design.ultrasonic ? (
          <g>
            <Box x={92} y={18} w={76} h={20} label="HC-SR04" state={worst(issues, "ultrasonico")} />
          </g>
        ) : null}

        <g>
          <rect x={barX} y={48} width={barW} height={22} rx={5} className={[styles.module, worst(issues, "linea") === "error" ? styles.moduleError : worst(issues, "linea") === "aviso" ? styles.moduleWarn : "", design.lineSensors === 0 ? styles.moduleDashed : ""].join(" ")} />
          {dots.map((x, i) => (
            <circle key={i} cx={x} cy={59} r={4.5} className={styles.sensorDot} />
          ))}
          {design.lineSensors === 0 ? (
            <text x={130} y={62.5} textAnchor="middle" className={styles.moduleText}>
              sin sensores de línea
            </text>
          ) : null}
          {worst(issues, "linea") ? (
            <g aria-hidden="true">
              <circle cx={barX + barW - 2} cy={50} r={7} className={worst(issues, "linea") === "error" ? styles.markError : styles.markWarn} />
              <text x={barX + barW - 2} y={53.5} textAnchor="middle" className={styles.markText}>
                {worst(issues, "linea") === "error" ? "!" : "?"}
              </text>
            </g>
          ) : null}
        </g>

        {colorX.map((x, i) => (
          <Box key={i} x={x - 18} y={76} w={36} h={18} label="color" state={worst(issues, "color")} />
        ))}

        <Box x={78} y={102} w={104} h={52} label={design.controller === "arduino-uno-r3" ? "UNO R3" : "ESP32"} state={worst(issues, "controlador")} />
        <Box
          x={92}
          y={164}
          w={76}
          h={30}
          label={design.driver === "tb6612fng" ? "TB6612FNG" : "sin driver"}
          state={worst(issues, "driver")}
          dashed={design.driver === "ninguno"}
        />

        <rect x={20} y={178} width={20} height={58} rx={4} className={styles.wheel} />
        <rect x={220} y={178} width={20} height={58} rx={4} className={styles.wheel} />
        <Box x={46} y={190} w={40} h={34} label="M" state={worst(issues, "motores")} />
        <Box x={174} y={190} w={40} h={34} label="M" state={worst(issues, "motores")} />

        <Box x={78} y={234} w={104} h={30} label={BATTERIES[design.battery].label.replace(/ \(.*\)/, "")} state={worst(issues, "bateria")} />
        <circle cx={130} cy={274} r={6} className={styles.caster} />
      </svg>
      <figcaption className={styles.legend}>
        Esquema, no a escala. Un módulo con{" "}
        <span className={styles.legendMark} aria-hidden="true">
          !
        </span>
        <span className="visually-hidden">signo de exclamación</span> tiene un error; con{" "}
        <span className={styles.legendMarkWarn} aria-hidden="true">
          ?
        </span>
        <span className="visually-hidden">signo de interrogación</span>, un aviso.
      </figcaption>
    </figure>
  );
}
