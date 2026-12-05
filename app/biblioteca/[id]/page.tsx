import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { Breadcrumbs, PageHeader, StatusBadge } from "@/components/ui";
import { CATEGORY_LABELS, COMPONENTS, TB6612_TRUTH_TABLE, getComponent } from "@/content/components";
import styles from "@/features/library/library.module.css";

export function generateStaticParams() {
  return COMPONENTS.map((c) => ({ id: c.id }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: getComponent(id)?.name ?? "Componente" };
}

export default async function ComponentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = getComponent(id);
  if (!c) notFound();
  const multiSource = c.sources.length > 1;
  const sourceShort = (sid: string) => c.sources.find((s) => s.id === sid)?.short ?? sid;

  return (
    <div className="page page--wide">
      <Breadcrumbs items={[{ label: "Biblioteca", href: "/biblioteca" }, { label: c.name }]} />
      <PageHeader
        eyebrow={`${c.maker} · ${CATEGORY_LABELS[c.category]}`}
        title={c.name}
        lead={c.summary}
        actions={<StatusBadge tone="success">Datos citados</StatusBadge>}
      />

      <div className={styles.sheet}>
        <div className={styles.main}>
          <section aria-labelledby="specs">
            <h2 id="specs" className="section-heading">
              Especificaciones
            </h2>
            <div className={styles.tableWrap}>
              <table className="data-table">
                <caption className="visually-hidden">Especificaciones de {c.name} con su fuente</caption>
                <thead>
                  <tr>
                    <th scope="col">Dato</th>
                    <th scope="col">Valor</th>
                    <th scope="col">{multiSource ? "Fuente" : "Sección"}</th>
                  </tr>
                </thead>
                <tbody>
                  {c.specs.map((s) => (
                    <tr key={s.label}>
                      <th scope="row">{s.label}</th>
                      <td>
                        <span className={styles.value}>{s.value}</span>
                        {s.note ? <span className={styles.specNote}>{s.note}</span> : null}
                      </td>
                      <td>
                        {multiSource ? <span className={styles.citeDoc}>{sourceShort(s.source)}</span> : null}
                        <span className={styles.cite}>{s.where}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="signals">
            <h2 id="signals" className="section-heading">
              Señales
            </h2>
            <div className={styles.tableWrap}>
              <table className="data-table">
                <caption className="visually-hidden">Señales de {c.name}</caption>
                <thead>
                  <tr>
                    <th scope="col">Señal</th>
                    <th scope="col">Función</th>
                  </tr>
                </thead>
                <tbody>
                  {c.signals.map((s) => (
                    <tr key={s.name}>
                      <th scope="row" className="mono">
                        {s.name}
                      </th>
                      <td>{s.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {c.id === "tb6612fng" ? (
            <section aria-labelledby="truth">
              <h2 id="truth" className="section-heading">
                Tabla de verdad por canal
              </h2>
              <p className="muted small">
                Tal como aparece en la sección «H-SW control function» de la hoja. X = cualquier nivel; OFF = salida en alta
                impedancia. La hoja no incluye la combinación IN1 = IN2 = L con PWM = L.
              </p>
              <div className={styles.tableWrap}>
                <table className={`data-table ${styles.truth}`}>
                  <caption className="visually-hidden">Tabla de verdad del TB6612FNG</caption>
                  <thead>
                    <tr>
                      <th scope="col">IN1</th>
                      <th scope="col">IN2</th>
                      <th scope="col">PWM</th>
                      <th scope="col">STBY</th>
                      <th scope="col">OUT1</th>
                      <th scope="col">OUT2</th>
                      <th scope="col">Modo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TB6612_TRUTH_TABLE.map((r, i) => (
                      <tr key={i}>
                        <td>{r.in1}</td>
                        <td>{r.in2}</td>
                        <td>{r.pwm}</td>
                        <td>{r.stby}</td>
                        <td>{r.out1}</td>
                        <td>{r.out2}</td>
                        <td>{r.mode}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          <section className={styles.cautions} aria-labelledby="cautions">
            <h2 id="cautions">
              <Icon name="alert" size={18} />
              Antes de conectarlo
            </h2>
            <ul>
              {c.cautions.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <p className="small">Si trabajas con baterías o motores, hazlo con un adulto o tu coach presente.</p>
          </section>
        </div>

        <aside className={styles.aside} aria-label="Pines, fuentes y temas relacionados">
          <section className={styles.panel} aria-labelledby="pins">
            <h2 id="pins">Orden de los pines</h2>
            <p>{c.pinOrder}</p>
          </section>

          <section className={styles.panel} aria-labelledby="fuentes">
            <h2 id="fuentes">Fuentes</h2>
            <ul className={styles.sources}>
              {c.sources.map((s) => (
                <li key={s.id}>
                  <a href={s.url} className={styles.sourceTitle} target="_blank" rel="noopener noreferrer">
                    {s.title}
                    <span className="visually-hidden"> (abre en otra pestaña)</span>
                  </a>
                  <span className={styles.cite}>
                    {s.publisher}. {s.edition}.
                  </span>
                  {s.note ? <span className={styles.cite}>{s.note}</span> : null}
                </li>
              ))}
            </ul>
          </section>

          {c.notStated.length > 0 ? (
            <section className={styles.panel} aria-labelledby="no-afirma">
              <h2 id="no-afirma">Consulta en la hoja de datos</h2>
              <p>Esta ficha no da estos datos porque no se verificaron en la fuente:</p>
              <ul>
                {c.notStated.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {c.related.length > 0 ? (
            <section className={styles.panel} aria-labelledby="relacionado">
              <h2 id="relacionado">Practica con este componente</h2>
              <ul>
                {c.related.map((r) => (
                  <li key={r.href}>
                    <Link href={r.href}>{r.label}</Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
