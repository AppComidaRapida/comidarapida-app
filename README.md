# Brasa Express · Buffet rápido

Aplicación web (PWA) de pedidos para un local de comida rápida tipo buffet. Solo HTML, CSS y JavaScript,
con Visual Studio Code y Firebase (Authentication, Firestore y Hosting). Sin frameworks ni compilación.

## Roles
| Rol | Ingreso | Qué hace |
|---|---|---|
| Cliente | Automático (sesión anónima) | Arma su plato (tamaño + porciones del buffet), agrega extras, elige recoger o domicilio y sigue su pedido en vivo. Puede cancelar mientras esté pendiente. |
| Administrador | Correo y contraseña + documento `usuarios/{uid}` con `rol: "admin"` | Atiende pedidos (pendiente → preparando → listo), administra el menú y activa o desactiva repartidores. |
| Repartidor | Se registra desde «Personal → Quiero ser repartidor»; el admin lo activa | Ve pedidos a domicilio listos, los toma (queda «en camino») y los marca entregados. |

## Estructura
```
.vscode/            Extensiones y ajustes del editor
css/styles.css      Estilos
icons/              Íconos de la app instalable
js/
  main.js           Punto de entrada: cabecera, rutas y permisos por rol
  arranque.js       Service worker, instalación PWA y sesión/rol
  firebase.js       Inicializa Firebase y reexporta el SDK
  firebase-config.js  Datos de TU proyecto (pégalos aquí)
  datos.js          Lecturas y escrituras de Firestore, menú de ejemplo, tamaños de plato
  estados.js        Estados del pedido y transiciones
  state.js          Estado global y carrito
  ui.js             Utilidades de interfaz (escape de HTML, toasts…)
  views/            cliente.js · admin.js · repartidor.js · acceso.js
firestore.rules     Seguridad por rol
firestore.indexes.json
firebase.json       Hosting + emuladores
manifest.webmanifest, service-worker.js   PWA
```

## Puesta en marcha
1. Consola de Firebase → crea el proyecto y registra una **app web**. Copia la config en `js/firebase-config.js`.
2. **Authentication** → activa *Anónimo* y *Correo/contraseña*.
3. **Firestore** → crea la base de datos.
4. Crea tu cuenta de administrador en Authentication → Usuarios, copia su **UID** y en Firestore crea
   `usuarios/{ese UID}` con los campos `rol` = `admin` y `nombre` = tu nombre.
5. Terminal de VS Code:
   ```
   npm install -g firebase-tools
   firebase login
   firebase use --add
   firebase deploy --only firestore:rules,hosting
   ```
6. Entra a la web → «Personal» → ingresa con tu cuenta admin → pestaña Menú → «Cargar menú de ejemplo».

Prueba local: extensión *Live Server* de VS Code, o `firebase emulators:start`.

## Límites conocidos
- Los precios los calcula el navegador. Las reglas validan la coherencia (total = subtotal + envío), pero no
  pueden recalcular los ítems. Para producción, validar el pedido con una Cloud Function.
- El alta de nuevos administradores es manual (consola). Los repartidores se aprueban desde el panel.
- Si se cambia el costo de envío, actualizar `ENVIO` en `js/datos.js` **y** el valor `1.5` en `firestore.rules`.
