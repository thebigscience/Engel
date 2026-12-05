import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { Breadcrumbs, PageHeader, StatusBadge } from "@/components/ui";
import { getAtlasEntry } from "@/content/atlas";
import { CATEGORY_LABELS, COMPONENTS, TB6612_TRUTH_TABLE, getComponent } from "@/content/components";
import { LESSONS } from "@/content/lessons";
import { getConcept } from "@/lib/curriculum/catalog";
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
  const atlas = getAtlasEntry(c.id);
  const concepts = (atlas?.concepts ?? []).flatMap((cid) => {
    const concept = getConcept(cid);
    const lesson = LESSONS.find((l) => l.curriculum?.concepts.includes(cid));
    return concept && lesson ? [{ id: cid, name: concept.concepto, href: `/lecciones/${lesson.id}`, lesson: lesson.title }] : [];
  });

  return (
    <div className="page page--wide">
      <Breadcrumbs items={[{ label: "Atlas de componentes", href: "/biblioteca" }, { label: c.name }]} />
      <PageHeader
        eyebrow={`${c.maker} · ${CATEGORY_LABELS[c.category]}`}
        title={c.name}
        lead={c.summary}
        actions={<StatusBadge tone="success">Datos citados</StatusBadge>}
      />

      {atlas ? (
        <nav className={styles.toc} aria-label="Secciones de la ficha">
          <a href="#como-funciona">Cómo funciona</a>
          <a href="#partes">Partes</a>
          <a href="#conexion">Conexión</a>
          <a href="#programa">Programa</a>
          <a href="#errores">Calibración y errores</a>
          <a href="#specs">Ficha técnica</a>
        </nav>
      ) : null}

      <div className={styles.sheet}>
        <div className={styles.main}>
          {atlas ? (
            <>
              <section aria-labelledby="como-funciona" className={styles.learn}>
                <h2 id="como-funciona" className="section-heading">
                  Cómo funciona
                </h2>
                <p className={styles.plain}>{atlas.kids}</p>
                <p>
                  <strong>Principio físico.</strong> {atlas.principle}
                </p>
                <ol className={styles.steps}>
                  {atlas.inside.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ol>
              </section>

              <section aria-labelledby="partes">
                <h2 id="partes" className="section-heading">
                  Partes
                </h2>
                <dl className={styles.parts}>
                  {atlas.parts.map((p) => (
                    <div key={p.name}>
                      <dt>{p.name}</dt>
                      <dd>{p.role}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section aria-labelledby="conexion">
                <h2 id="conexion" className="section-heading">
                  Conexión de ejemplo
                </h2>
                <p className="muted small">Con {atlas.wiring.board}. Desconecta la alimentación mientras cableas.</p>
                <ol className={styles.steps}>
                  {atlas.wiring.steps.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ol>
              </section>

              <section aria-labelledby="programa">
                <h2 id="programa" className="section-heading">
                  Programa de prueba
                </h2>
                <pre className={styles.code} aria-label={atlas.code.lang === "cpp" ? "Código Arduino C++" : "Código Python"}>
                  <code>{atlas.code.source}</code>
                </pre>
                {atlas.code.note ? <p className="muted small">{atlas.code.note}</p> : null}
              </section>

              <section aria-labelledby="errores">
                <h2 id="errores" className="section-heading">
                  Calibración y errores frecuentes
                </h2>
                <ol className={styles.steps}>
                  {atlas.calibration.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ol>
                <div className={styles.tableWrap}>
                  <table className="data-table">
                    <caption className="visually-hidden">Errores frecuentes con {c.name}</caption>
                    <thead>
                      <tr>
                        <th scope="col">Lo que ves</th>
                        <th scope="col">Causa probable</th>
                        <th scope="col">Qué hacer</th>
                      </tr>
                    </thead>
                    <tbody>
                      {atlas.mistakes.map(([symptom, cause, fix]) => (
                        <tr key={symptom}>
                          <th scope="row">{symptom}</th>
                          <td>{cause}</td>
                          <td>{fix}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <h3 className={styles.subhead}>Restricciones</h3>
                <ul className={styles.limits}>
                  {atlas.limits.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </section>
            </>
          ) : null}

          <section aria-labelledby="specs">
            <h2 id="specs" className="section-heading">
              {atlas ? "Ficha técnica" : "Especificaciones"}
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

          {concepts.length > 0 ? (
            <section className={styles.panel} aria-labelledby="en-el-curso">
              <h2 id="en-el-curso">Dónde lo aprendes</h2>
              <ul>
                {concepts.map((k) => (
                  <li key={k.id}>
                    <Link href={k.href}>{k.name}</Link>
                    <span className={styles.cite}>{k.lesson}</span>
                  </li>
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
