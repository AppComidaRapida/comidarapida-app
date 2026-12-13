import { ESTADOS } from "./estados.js";

export const $ = (s, r = document) => r.querySelector(s);
// Todo texto escrito por usuarios se escapa antes de insertarlo como HTML (evita XSS).
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const dinero = (n) => "$" + Number(n || 0).toFixed(2);
export const hora = (ts) => ts?.toDate
  ? ts.toDate().toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit" }) : "…";
export const etiqueta = (e) => `<span class="estado ${esc(e)}">${esc(ESTADOS[e] || e)}</span>`;

// Limpieza al cambiar de vista (cancelar suscripciones a Firestore, etc.)
let limpiezas = [];
export const alLimpiar = (f) => limpiezas.push(f);
export function limpiarVista() { limpiezas.forEach((f) => { try { f(); } catch { /* ya cerrada */ } }); limpiezas = []; }

export function toast(texto, tipo = "ok") {
  const t = document.createElement("div");
  t.className = "toast " + tipo; t.textContent = texto; t.setAttribute("role", "status");
  document.body.append(t); setTimeout(() => t.remove(), 3500);
}
