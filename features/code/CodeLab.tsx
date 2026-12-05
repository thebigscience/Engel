"use client";
/** Laboratorio de código: Python en el navegador y bloques que generan C++ de Arduino. */
import { useId, useState } from "react";
import { ArduinoLab } from "./ArduinoLab";
import { PythonLab } from "./PythonLab";
import s from "./code.module.css";

export function CodeLab() {
  const uid = useId();
  const [tab, setTab] = useState<"python" | "arduino">("python");
  return (
    <div className={s.lab}>
      <div className={s.tabs} role="tablist" aria-label="Lenguaje">
        <button type="button" role="tab" id={`${uid}-t-py`} aria-controls={`${uid}-p`} aria-selected={tab === "python"} className={s.tab} onClick={() => setTab("python")}>
          Python
        </button>
        <button type="button" role="tab" id={`${uid}-t-ino`} aria-controls={`${uid}-p`} aria-selected={tab === "arduino"} className={s.tab} onClick={() => setTab("arduino")}>
          Arduino C++ con bloques
        </button>
      </div>
      <div id={`${uid}-p`} role="tabpanel" aria-labelledby={tab === "python" ? `${uid}-t-py` : `${uid}-t-ino`}>
        {tab === "python" ? <PythonLab /> : <ArduinoLab />}
      </div>
    </div>
  );
}
