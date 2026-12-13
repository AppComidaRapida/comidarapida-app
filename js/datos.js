// Capa de datos: todas las lecturas y escrituras de Firestore pasan por aquí.
import { db, collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, limit, onSnapshot, serverTimestamp } from "./firebase.js";

export const ENVIO = 1.5; // debe coincidir con firestore.rules
export const PLATOS = [
  { id: "pequeno", nombre: "Pequeño", precio: 3.5, max: 3 },
  { id: "mediano", nombre: "Mediano", precio: 5, max: 4 },
  { id: "grande", nombre: "Grande", precio: 6.5, max: 6 }
];
// Categorías del buffet: se eligen dentro del plato. Las demás son extras con precio propio.
export const ESTACIONES = ["Proteínas", "Guarniciones", "Ensaladas", "Salsas"];
export const CATEGORIAS = [...ESTACIONES, "Bebidas", "Postres"];

export const MENU_BASE = [
  { id: "pr1", categoria: "Proteínas", emoji: "🍗", nombre: "Pollo asado" },
  { id: "pr2", categoria: "Proteínas", emoji: "🥩", nombre: "Carne en salsa" },
  { id: "pr3", categoria: "Proteínas", emoji: "🐟", nombre: "Pescado frito" },
  { id: "pr4", categoria: "Proteínas", emoji: "🍖", nombre: "Albóndigas" },
  { id: "gu1", categoria: "Guarniciones", emoji: "🍚", nombre: "Arroz blanco" },
  { id: "gu2", categoria: "Guarniciones", emoji: "🍟", nombre: "Papas fritas" },
  { id: "gu3", categoria: "Guarniciones", emoji: "🫘", nombre: "Menestra" },
  { id: "gu4", categoria: "Guarniciones", emoji: "🥔", nombre: "Puré de papa" },
  { id: "en1", categoria: "Ensaladas", emoji: "🥗", nombre: "Ensalada mixta" },
  { id: "en2", categoria: "Ensaladas", emoji: "🥬", nombre: "Ensalada de col" },
  { id: "sa1", categoria: "Salsas", emoji: "🍯", nombre: "Salsa BBQ" },
  { id: "sa2", categoria: "Salsas", emoji: "🌶️", nombre: "Salsa de ají" },
  { id: "be1", categoria: "Bebidas", emoji: "🥤", nombre: "Gaseosa 500 ml", precio: 1.5 },
  { id: "be2", categoria: "Bebidas", emoji: "🧃", nombre: "Jugo natural", precio: 1.8 },
  { id: "po1", categoria: "Postres", emoji: "🍮", nombre: "Flan", precio: 1.5 },
  { id: "po2", categoria: "Postres", emoji: "🍫", nombre: "Brownie", precio: 2 }
];

const lista = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
const porFecha = (a, b) => (b.creado?.seconds || 0) - (a.creado?.seconds || 0);
const escuchar = (q, cb, fallo) => onSnapshot(q, (s) => cb(lista(s).sort(porFecha)),
  (e) => { console.error(e); fallo?.(e); });

/* ---- Menú ---- */
export async function obtenerMenu() {
  try {
    const m = lista(await getDocs(collection(db, "menu"))).filter((x) => x.disponible !== false);
    if (m.length) return m;
  } catch (e) { console.warn("Menú de respaldo:", e.message); }
  return MENU_BASE;
}
export const escucharMenu = (cb) => onSnapshot(collection(db, "menu"), (s) => cb(lista(s)));
export const guardarPlato = (p) => addDoc(collection(db, "menu"), { ...p, disponible: true });
export const marcarPlato = (id, disponible) => updateDoc(doc(db, "menu", id), { disponible });
export const borrarPlato = (id) => deleteDoc(doc(db, "menu", id));
export async function cargarMenuBase() {
  for (const { id, ...m } of MENU_BASE) await setDoc(doc(db, "menu", id), { ...m, disponible: true });
}

/* ---- Pedidos ---- */
export const crearPedido = (p) => addDoc(collection(db, "orders"), { ...p, estado: "pendiente", creado: serverTimestamp() });
export const cambiarEstado = (id, estado) => updateDoc(doc(db, "orders", id), { estado });
export const tomarPedido = (id, uid, nombre) =>
  updateDoc(doc(db, "orders", id), { estado: "en_camino", repartidorId: uid, repartidorNombre: nombre });

export const escucharMisPedidos = (uid, cb) =>
  escuchar(query(collection(db, "orders"), where("uid", "==", uid)), cb);
export const escucharPedidosAdmin = (cb, fallo) =>
  escuchar(query(collection(db, "orders"), orderBy("creado", "desc"), limit(150)), cb, fallo);
export const escucharDisponibles = (cb) =>
  escuchar(query(collection(db, "orders"), where("tipo", "==", "domicilio"), where("estado", "==", "listo")), cb);
export const escucharMisEntregas = (uid, cb) =>
  escuchar(query(collection(db, "orders"), where("repartidorId", "==", uid)), cb);

/* ---- Usuarios y roles ---- */
export async function obtenerPerfil(uid) {
  const s = await getDoc(doc(db, "usuarios", uid));
  return s.exists() ? s.data() : null;
}
export const crearPerfilRepartidor = (uid, nombre, correo) =>
  setDoc(doc(db, "usuarios", uid), { rol: "repartidor", activo: false, nombre, correo, creado: serverTimestamp() });
export const escucharRepartidores = (cb) =>
  onSnapshot(query(collection(db, "usuarios"), where("rol", "==", "repartidor")), (s) => cb(lista(s)));
export const activarRepartidor = (uid, activo) => updateDoc(doc(db, "usuarios", uid), { activo });
