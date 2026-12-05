"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { EmptyState } from "@/components/ui";
import {
  CATEGORY_LABELS,
  COMPONENT_CATEGORIES,
  COMPONENTS,
  searchComponents,
  type ComponentCategory,
} from "@/content/components";
import styles from "./library.module.css";

export function LibraryBrowser({ initialQuery = "" }: { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<ComponentCategory | "todas">("todas");
  const inputId = useId();
  const results = searchComponents(query, category);
  const filters: (ComponentCategory | "todas")[] = ["todas", ...COMPONENT_CATEGORIES];

  return (
    <section className={styles.browser} aria-label="Buscar en la biblioteca">
      <div className={styles.searchRow}>
        <div className={styles.searchField}>
          <label htmlFor={inputId}>Buscar componente</label>
          <input
            id={inputId}
            type="search"
            className={styles.search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ej.: i2c, Echo, motor"
            autoComplete="off"
          />
        </div>
        <div className={styles.filters} role="group" aria-label="Filtrar por tipo">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              className={styles.filter}
              aria-pressed={category === f}
              onClick={() => setCategory(f)}
            >
              {f === "todas" ? "Todos" : CATEGORY_LABELS[f]}
            </button>
          ))}
        </div>
      </div>

      <p className={styles.count} aria-live="polite">
        {results.length === COMPONENTS.length
          ? `${results.length} fichas`
          : `${results.length} de ${COMPONENTS.length} fichas`}
      </p>

      {results.length === 0 ? (
        <EmptyState icon="library" title="Ninguna ficha coincide">
          <p>Prueba con el nombre del chip, una señal (SDA, Trig, PWMA) o quita el filtro de tipo.</p>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => {
              setQuery("");
              setCategory("todas");
            }}
          >
            Ver todas las fichas
          </button>
        </EmptyState>
      ) : (
        <ul className={styles.list}>
          {results.map((c) => (
            <li key={c.id} className={styles.row}>
              <div className={styles.rowName}>
                <Link href={`/biblioteca/${c.id}`} className={styles.rowLink}>
                  {c.name}
                </Link>
                <span className={styles.maker}>
                  {c.maker} · {CATEGORY_LABELS[c.category]}
                </span>
              </div>
              <p className={styles.rowSummary}>{c.summary}</p>
              <dl className={styles.rowFacts}>
                <div>
                  <dt>Alimentación</dt>
                  <dd>{c.supply}</dd>
                </div>
                <div>
                  <dt>Interfaz</dt>
                  <dd>{c.interface}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
