/**
 * Cinemática de un robot diferencial (dos ruedas motrices independientes).
 *
 *   v = (vR + vL) / 2        velocidad lineal del centro del eje   [m/s]
 *   ω = (vR − vL) / b        velocidad angular (b = separación entre ruedas) [rad/s]
 *   R = v / ω = (b/2)·(vR + vL)/(vR − vL)   radio de giro
 * Integración exacta por arco (no Euler): con v y ω constantes durante dt, el robot recorre
 * un arco de circunferencia. Hipótesis: ruedas sin deslizamiento, contacto puntual, sin
 * inercia (la inercia de motores se modela aparte en line-follower.ts).
 * Convención: x a la derecha, y hacia arriba, θ medido desde +x en sentido antihorario.
 */
export interface Pose {
  x: number;
  y: number;
  theta: number;
}

export function bodyVelocity(vL: number, vR: number, wheelBase: number): { v: number; omega: number } {
  return { v: (vR + vL) / 2, omega: (vR - vL) / wheelBase };
}

export function turningRadius(vL: number, vR: number, wheelBase: number): number {
  if (vR === vL) return Infinity;
  return ((wheelBase / 2) * (vR + vL)) / (vR - vL);
}

export function integrate(pose: Pose, vL: number, vR: number, wheelBase: number, dt: number): Pose {
  const { v, omega } = bodyVelocity(vL, vR, wheelBase);
  if (Math.abs(omega) < 1e-9) {
    return { x: pose.x + v * dt * Math.cos(pose.theta), y: pose.y + v * dt * Math.sin(pose.theta), theta: pose.theta };
  }
  const theta = pose.theta + omega * dt;
  const r = v / omega;
  return {
    x: pose.x + r * (Math.sin(theta) - Math.sin(pose.theta)),
    y: pose.y - r * (Math.cos(theta) - Math.cos(pose.theta)),
    theta: normalizeAngle(theta),
  };
}

export function normalizeAngle(a: number): number {
  let x = a % (2 * Math.PI);
  if (x > Math.PI) x -= 2 * Math.PI;
  if (x <= -Math.PI) x += 2 * Math.PI;
  return x;
}
