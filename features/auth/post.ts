/** POST JSON al mismo origen; devuelve el cuerpo y el estado. Nunca registra lo que envía. */
export async function postJson<T = Record<string, unknown>>(url: string, body: unknown): Promise<{ status: number; data: T }> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" });
    const data = (await res.json().catch(() => ({}))) as T;
    return { status: res.status, data };
  } catch {
    return { status: 0, data: { error: "Sin conexión con el servidor. Revisa tu internet e inténtalo otra vez." } as T };
  }
}
