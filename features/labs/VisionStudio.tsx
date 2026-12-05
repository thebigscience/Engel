"use client";
/**
 * Vision Studio: pipeline de visión para seguimiento de línea con OpenCV.js real (WebAssembly)
 * en el navegador. Muestra cada etapa, el centro de la línea, los marcadores verdes y el código.
 * El código en Python es solo una traducción de referencia: aquí no se ejecuta Python.
 */
import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent } from "react";
import { opencvJs, python } from "@/lib/vision/code";
import { OPENCV_MEGABYTES, loadOpenCv, openCvVersion } from "@/lib/vision/load";
import { DEFAULT_PARAMS, runPipeline, type Cv, type MorphOp, type ThresholdMode, type VisionParams, type VisionResult } from "@/lib/vision/pipeline";
import { SCENE_H, SCENE_SPECS, SCENE_W, renderScene, type Rgba } from "@/lib/vision/scenes";
import { Readout, Slider, fmt } from "./controls";
import s from "./labs.module.css";
import v from "./vision.module.css";

type Engine = { state: "idle" } | { state: "loading" } | { state: "ready"; cv: Cv; version: string | null } | { state: "error"; message: string };

function Frame({ image, label }: { image: Rgba; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.putImageData(new ImageData(new Uint8ClampedArray(image.data), image.width, image.height), 0, 0);
  }, [image]);
  return <canvas ref={ref} width={image.width} height={image.height} className={v.canvas} role="img" aria-label={label} />;
}

/** Reduce una imagen subida a 160×120 recortando al centro, sin enviarla a ningún servidor. */
async function fileToRgba(file: File): Promise<Rgba> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = SCENE_W;
  canvas.height = SCENE_H;
  const ctx = canvas.getContext("2d")!;
  const scale = Math.max(SCENE_W / bitmap.width, SCENE_H / bitmap.height);
  const w = bitmap.width * scale;
  const h = bitmap.height * scale;
  ctx.drawImage(bitmap, (SCENE_W - w) / 2, (SCENE_H - h) / 2, w, h);
  bitmap.close();
  const data = ctx.getImageData(0, 0, SCENE_W, SCENE_H);
  return { width: SCENE_W, height: SCENE_H, data: data.data };
}

export function VisionStudio() {
  const uid = useId();
  const [engine, setEngine] = useState<Engine>({ state: "idle" });
  const [sceneId, setSceneId] = useState<string>("recta");
  const [upload, setUpload] = useState<{ name: string; image: Rgba } | null>(null);
  const [p, setP] = useState<VisionParams>(DEFAULT_PARAMS);
  const [codeTab, setCodeTab] = useState<"js" | "py">("js");
  const [uploadError, setUploadError] = useState("");

  const image = useMemo(() => upload?.image ?? renderScene(sceneId), [upload, sceneId]);
  const scene = SCENE_SPECS.find((x) => x.id === sceneId)!;
  const result: VisionResult | { error: string } | null = useMemo(() => {
    if (engine.state !== "ready") return null;
    try {
      return runPipeline(engine.cv, image, p);
    } catch (e) {
      return { error: e instanceof Error ? e.message : String(e) };
    }
  }, [engine, image, p]);

  const set = <K extends keyof VisionParams>(k: K, value: VisionParams[K]) => setP((prev) => ({ ...prev, [k]: value }));

  async function start() {
    setEngine({ state: "loading" });
    try {
      const cv = await loadOpenCv();
      setEngine({ state: "ready", cv, version: openCvVersion(cv) });
    } catch (e) {
      setEngine({ state: "error", message: e instanceof Error ? e.message : String(e) });
    }
  }

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadError("");
    if (!file.type.startsWith("image/")) return setUploadError("Ese archivo no es una imagen.");
    if (file.size > 10 * 1024 * 1024) return setUploadError("La imagen pesa más de 10 MB.");
    try {
      setUpload({ name: file.name, image: await fileToRgba(file) });
    } catch {
      setUploadError("No se pudo leer la imagen.");
    }
  }

  const ok = result && !("error" in result) ? result : null;
  const truthNote = !upload && ok && scene.truthCx !== null ? ` El centro real de la escena es x = ${scene.truthCx}; diferencia ${fmt(ok.line.cx - scene.truthCx, 1)} px.` : "";

  return (
    <div className={v.studio}>
      <section className={v.engine} aria-labelledby={`${uid}-engine`}>
        <h2 id={`${uid}-engine`} className={s.h2}>
          Motor de visión
        </h2>
        {engine.state === "ready" ? (
          <p className={v.engineOk}>
            OpenCV.js {engine.version ?? ""} compilado a WebAssembly, ejecutándose en tu navegador. No es Python: el código en Python de abajo es la traducción equivalente
            para una Raspberry Pi y no se ejecuta aquí.
          </p>
        ) : (
          <>
            <p className={v.note}>
              El procesamiento usa OpenCV.js, la versión de OpenCV para navegadores. Se descarga una vez (unos {OPENCV_MEGABYTES} MB) desde este mismo sitio y después
              funciona sin conexión.
            </p>
            <div>
              <button type="button" className="btn btn--primary" onClick={start} disabled={engine.state === "loading"}>
                {engine.state === "loading" ? "Cargando OpenCV.js…" : "Cargar OpenCV.js"}
              </button>
            </div>
            {engine.state === "error" ? (
              <p role="alert" className={v.error}>
                {engine.message} Revisa la conexión y vuelve a intentarlo.
              </p>
            ) : null}
          </>
        )}
      </section>

      <section className={v.source} aria-labelledby={`${uid}-source`}>
        <h2 id={`${uid}-source`} className={s.h2}>
          Imagen
        </h2>
        <div className={v.chips} role="group" aria-label="Escenas de prueba">
          {SCENE_SPECS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              className={v.chip}
              aria-pressed={!upload && sceneId === sc.id}
              onClick={() => {
                setUpload(null);
                setSceneId(sc.id);
              }}
            >
              {sc.label}
            </button>
          ))}
        </div>
        <p className={v.note}>{upload ? `Imagen propia: ${upload.name}, reducida a ${SCENE_W}×${SCENE_H}.` : scene.description}</p>
        <div className={v.upload}>
          <label htmlFor={`${uid}-file`}>Probar con una foto tuya de la pista</label>
          <input id={`${uid}-file`} type="file" accept="image/*" onChange={onFile} />
          <p className={v.note}>La imagen se procesa solo en tu navegador: no se sube a ningún servidor ni se guarda. Evita fotos con personas.</p>
          {uploadError ? <p role="alert" className={v.error}>{uploadError}</p> : null}
        </div>
      </section>

      <section className={v.stages} aria-labelledby={`${uid}-stages`}>
        <h2 id={`${uid}-stages`} className={s.h2}>
          Etapas del pipeline
        </h2>
        <div className={v.gallery}>
          {(ok ? ok.stages : [{ id: "original", label: "Original", image }]).map((st) => (
            <figure key={st.id} className={v.figure}>
              <Frame image={st.image} label={`${st.label}${st.id === "resultado" && ok ? `. ${ok.decision}` : ""}`} />
              <figcaption>{st.label}</figcaption>
            </figure>
          ))}
        </div>
        {result && "error" in result ? <p role="alert" className={v.error}>OpenCV.js falló: {result.error}</p> : null}
        {!ok && engine.state !== "ready" ? <p className={v.note}>Carga OpenCV.js para ver las etapas y los resultados.</p> : null}
      </section>

      {ok ? (
        <section className={v.results} aria-labelledby={`${uid}-res`}>
          <h2 id={`${uid}-res`} className={s.h2}>
            Lo que decide el robot
          </h2>
          <p className={v.decision} aria-live="polite">
            {ok.decision}
          </p>
          <Readout
            items={[
              { label: "Línea en la franja", value: ok.line.found ? "sí" : "no", strong: true },
              { label: "Centro cx", value: ok.line.found ? `${fmt(ok.line.cx, 1)} px` : "—" },
              { label: "Error normalizado", value: ok.line.found ? fmt(ok.line.error, 3) : "—" },
              { label: "Píxeles de línea", value: String(ok.maskPixels) },
              { label: "Manchas en la máscara", value: String(ok.blobs) },
              { label: "Marcadores verdes", value: ok.markers.length ? ok.markers.map((g) => `${g.side} (${Math.round(g.area)} px²)`).join(", ") : "ninguno" },
              { label: "Umbral usado", value: ok.thresholdUsed === null ? "adaptativo (por píxel)" : String(Math.round(ok.thresholdUsed)) },
              { label: "Tiempo de OpenCV.js", value: `${fmt(ok.ms, 1)} ms` },
            ]}
          />
          {truthNote ? <p className={v.note}>{truthNote.trim()}</p> : null}
        </section>
      ) : null}

      <section className={v.controls} aria-labelledby={`${uid}-ctl`}>
        <h2 id={`${uid}-ctl`} className={s.h2}>
          Parámetros
        </h2>
        <fieldset className={v.group}>
          <legend>Preparar la imagen</legend>
          <div className="field">
            <label htmlFor={`${uid}-blur`}>Desenfoque gaussiano</label>
            <select id={`${uid}-blur`} className="select" value={p.blur} onChange={(e) => set("blur", Number(e.target.value) as VisionParams["blur"])}>
              <option value={0}>Sin desenfoque</option>
              <option value={3}>3×3</option>
              <option value={5}>5×5</option>
              <option value={7}>7×7</option>
            </select>
          </div>
        </fieldset>
        <fieldset className={v.group}>
          <legend>Umbral (separar línea y piso)</legend>
          <div className={v.chips} role="radiogroup" aria-label="Tipo de umbral">
            {(["fijo", "otsu", "adaptativo"] as ThresholdMode[]).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={p.threshold === m} className={v.chip} onClick={() => set("threshold", m)}>
                {m === "fijo" ? "Fijo" : m === "otsu" ? "Otsu (automático)" : "Adaptativo"}
              </button>
            ))}
          </div>
          {p.threshold === "fijo" ? <Slider id="vs-thr" label="Umbral fijo" min={0} max={255} step={1} value={p.thresholdValue} onChange={(x) => set("thresholdValue", x)} /> : null}
          {p.threshold === "adaptativo" ? (
            <>
              <div className="field">
                <label htmlFor={`${uid}-block`}>Tamaño del vecindario</label>
                <select id={`${uid}-block`} className="select" value={p.adaptiveBlock} onChange={(e) => set("adaptiveBlock", Number(e.target.value))}>
                  {[11, 21, 31, 41, 51].map((n) => (
                    <option key={n} value={n}>
                      {n}×{n} px
                    </option>
                  ))}
                </select>
              </div>
              <Slider id="vs-c" label="Constante C (cuánto más oscuro que el vecindario)" min={0} max={40} step={1} value={p.adaptiveC} onChange={(x) => set("adaptiveC", x)} />
            </>
          ) : null}
        </fieldset>
        <fieldset className={v.group}>
          <legend>Morfología (limpiar la máscara)</legend>
          <div className={v.chips} role="radiogroup" aria-label="Operación morfológica">
            {(["ninguna", "apertura", "cierre"] as MorphOp[]).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={p.morph === m} className={v.chip} onClick={() => set("morph", m)}>
                {m === "ninguna" ? "Ninguna" : m === "apertura" ? "Apertura (quita puntos)" : "Cierre (tapa huecos)"}
              </button>
            ))}
          </div>
          {p.morph !== "ninguna" ? (
            <div className="field">
              <label htmlFor={`${uid}-mk`}>Tamaño del kernel</label>
              <select id={`${uid}-mk`} className="select" value={p.morphK} onChange={(e) => set("morphK", Number(e.target.value) as VisionParams["morphK"])}>
                <option value={3}>3×3</option>
                <option value={5}>5×5</option>
                <option value={7}>7×7</option>
              </select>
            </div>
          ) : null}
        </fieldset>
        <fieldset className={v.group}>
          <legend>Dónde buscar la línea</legend>
          <Slider id="vs-roi" label="Franja inferior (fracción de la altura)" min={0.1} max={1} step={0.01} value={p.roi} onChange={(x) => set("roi", x)} />
        </fieldset>
        <fieldset className={v.group}>
          <legend>Marcadores verdes (HSV)</legend>
          <label className={s.check}>
            <input type="checkbox" checked={p.green} onChange={(e) => set("green", e.target.checked)} />
            Buscar verde
          </label>
          {p.green ? (
            <>
              <label className={s.check}>
                <input type="checkbox" checked={p.excludeGreen} onChange={(e) => set("excludeGreen", e.target.checked)} />
                Restar el verde de la máscara de la línea
              </label>
              <Slider id="vs-hlo" label="Tono mínimo H (0–180)" min={0} max={180} step={1} value={p.hueLo} onChange={(x) => set("hueLo", Math.min(x, p.hueHi))} />
              <Slider id="vs-hhi" label="Tono máximo H (0–180)" min={0} max={180} step={1} value={p.hueHi} onChange={(x) => set("hueHi", Math.max(x, p.hueLo))} />
              <Slider id="vs-s" label="Saturación mínima S" min={0} max={255} step={1} value={p.satMin} onChange={(x) => set("satMin", x)} />
              <Slider id="vs-v" label="Valor mínimo V" min={0} max={255} step={1} value={p.valMin} onChange={(x) => set("valMin", x)} />
            </>
          ) : null}
        </fieldset>
        <button type="button" className="btn btn--ghost" onClick={() => setP(DEFAULT_PARAMS)}>
          Restablecer parámetros
        </button>
      </section>

      <section className={v.code} aria-labelledby={`${uid}-code`}>
        <h2 id={`${uid}-code`} className={s.h2}>
          Código
        </h2>
        <div className={v.chips} role="tablist" aria-label="Lenguaje">
          <button type="button" role="tab" id={`${uid}-tab-js`} aria-selected={codeTab === "js"} aria-controls={`${uid}-panel`} className={v.chip} onClick={() => setCodeTab("js")}>
            OpenCV.js (lo que se ejecuta)
          </button>
          <button type="button" role="tab" id={`${uid}-tab-py`} aria-selected={codeTab === "py"} aria-controls={`${uid}-panel`} className={v.chip} onClick={() => setCodeTab("py")}>
            Python equivalente (no se ejecuta aquí)
          </button>
        </div>
        <pre id={`${uid}-panel`} role="tabpanel" aria-labelledby={`${uid}-tab-${codeTab}`} className={v.pre} tabIndex={0}>
          <code>{codeTab === "js" ? opencvJs(p) : python(p)}</code>
        </pre>
      </section>

      <section className={s.try} aria-labelledby={`${uid}-try`}>
        <h2 id={`${uid}-try`} className={s.h2}>
          Prueba esto
        </h2>
        <ul>
          <li>En «Sombra del robot», compara el umbral fijo, Otsu y el adaptativo. ¿Cuál deja solo la línea en la máscara?</li>
          <li>En «Ruido de sensor», cuenta las manchas. Activa la apertura 3×3 o un desenfoque 5×5 y vuelve a contar.</li>
          <li>En «Intersección con verde», quita «Restar el verde de la máscara». ¿Cuánto se mueve el centro cx y por qué?</li>
          <li>Con el umbral adaptativo, mira el centro del cruce en «Intersección con verde». ¿Por qué aparece un hueco donde la zona oscura es grande?</li>
          <li>En «Hueco en la línea», sube la franja inferior hasta que la línea vuelva a aparecer. ¿Qué precio tiene mirar más lejos?</li>
        </ul>
      </section>
    </div>
  );
}
