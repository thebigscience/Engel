"use client";

/**
 * Mi robot (Kids): tu robot con las piezas ganadas, qué pieza da cada misión, un lugar para
 * ponerlo a prueba (arena de bloques) y la bitácora ilustrada.
 */
import Link from "next/link";
import { Bitacora } from "./Bitacora";
import { Chispa } from "./Chispa";
import { PARTS } from "./missions";
import { AVATAR_COLORS, useAvatarColor, useKidsProgress } from "./useKidsProgress";
import styles from "./kids.module.css";

export function MyRobot() {
  const { parts } = useKidsProgress();
  const color = useAvatarColor();

  return (
    <div className={styles.home} data-route="kids">
      <header className={styles.pageHead}>
        <h1 className={styles.title}>Mi robot</h1>
        <p className={styles.lead}>Tu robot gana una pieza con cada misión clave. Las piezas que faltan se ven como plano punteado.</p>
      </header>

      <section className={styles.robotPanel} aria-labelledby="chispa">
        <div className={styles.robot}>
          <h2 id="chispa" className={styles.srOnly}>
            Tu robot
          </h2>
          <Chispa parts={parts} size={240} color={color.value} title="Tu robot con sus piezas" />
          <div role="radiogroup" aria-label="Color de tu robot" className={styles.colors}>
            {AVATAR_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={color.id === c.id}
                aria-label={c.label}
                className={styles.swatch}
                style={{ background: c.value }}
                onClick={() => color.set(c.id)}
              />
            ))}
          </div>
        </div>

        <div className={styles.partsBox}>
          <h2 className={styles.panelTitle}>Piezas</h2>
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
    </div>
  );
}
