"use client";

/**
 * Mi robot (Kids): el taller 3D donde se arma el robot seguidor de línea, las insignias que dan
 * las misiones y la bitácora ilustrada.
 */
import Link from "next/link";
import { Bitacora } from "./Bitacora";
import { PARTS } from "./missions";
import { RobotWorkshop } from "./robot3d/RobotWorkshop";
import { useKidsProgress } from "./useKidsProgress";
import styles from "./kids.module.css";

export function MyRobot() {
  const { parts } = useKidsProgress();

  return (
    <RobotWorkshop>
      <section className={styles.robotPanel} aria-labelledby="insignias">
        <div className={styles.partsBox}>
          <h2 id="insignias" className={styles.panelTitle}>
            Insignias de las misiones
          </h2>
          <p className={styles.lead}>Cada misión clave te da una insignia para tu robot.</p>
          <ul className={styles.parts}>
            {PARTS.map((p) => {
              const has = parts.includes(p.part);
              return (
                <li key={p.part} className={styles.part} data-has={has ? "true" : undefined}>
                  <span className={styles.partState}>{has ? "Ganada" : "Falta"}</span>
                  <span className={styles.partName}>{p.label}</span>
                  <span className={styles.partHow}>
                    {has ? "La ganaste en " : "Se gana en "}
                    <Link href={p.stations[0]!.href}>{p.stations[0]!.title}</Link>
                  </span>
                </li>
              );
            })}
          </ul>
          <Link href="/arena/kids" className={styles.secondaryCta}>
            Pon a prueba tu robot con bloques
          </Link>
        </div>
      </section>

      <Bitacora />
    </RobotWorkshop>
  );
}
