// Estado global mínimo: sesión, rol, menú y carrito.
const KEY = "brasa-carrito";
const leer = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };

const estado = { usuario: null, perfil: null, rol: "cliente", menu: [], carrito: leer(), instalable: null };
const suscriptores = new Set();

export const getState = () => estado;
export function setState(parcial) { Object.assign(estado, parcial); suscriptores.forEach((f) => f(estado)); }
export function subscribe(f) { suscriptores.add(f); return () => suscriptores.delete(f); }

function guardar() {
  try { localStorage.setItem(KEY, JSON.stringify(estado.carrito)); } catch { /* sin almacenamiento */ }
  setState({ carrito: [...estado.carrito] });
}
export function agregarLinea(l) {
  const e = estado.carrito.find((x) => x.clave === l.clave);
  if (e) e.cantidad++; else estado.carrito.push({ ...l, cantidad: 1 });
  guardar();
}
export function cambiarCantidad(clave, d) {
  const l = estado.carrito.find((x) => x.clave === clave);
  if (!l) return;
  l.cantidad += d;
  if (l.cantidad <= 0) estado.carrito = estado.carrito.filter((x) => x !== l);
  guardar();
}
export function vaciarCarrito() { estado.carrito = []; guardar(); }
export const subtotal = () => Math.round(estado.carrito.reduce((s, l) => s + l.precio * l.cantidad, 0) * 100) / 100;
