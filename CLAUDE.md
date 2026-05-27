# CLAUDE.md — Lana & Lino

Este archivo es el contexto maestro del proyecto. Leerlo completo antes de escribir
cualquier línea de código. Todas las reglas aquí definidas tienen prioridad máxima.

---

## 1. Contexto del proyecto

Desarrollar una página web para **Lana & Lino**, empresa de indumentaria orientada a
ventas online.

La web debe incluir:
- Catálogo público de productos con buscador y filtros
- Sección de favoritos
- Carrito de compras
- Pantalla de pago simulada
- Gestión de usuarios (registro, login, edición de datos)
- Panel de administrador para crear productos y modificar stock
- Modo claro y modo oscuro

---

## 2. Reglas estrictas del proyecto

- Usar **solo HTML, CSS y JavaScript puro**. Sin frameworks ni librerías externas.
- **No modificar ningún archivo del backend.**
- **No inventar endpoints.** Usar únicamente los documentados en la Sección 4.
- No usar emojis en la interfaz. Usar solo iconos de **Lucide** (ver Sección 12).
- La interfaz debe ser **responsive**: desktop, tablet y móvil.
- Si hay ambigüedad en un requerimiento, detenerse y preguntar antes de avanzar.

---

## 3. Stack y configuración

### Estructura general del proyecto
```
/lanaylino/           ← raíz del proyecto (abrir esta carpeta en Claude Code)
  /backend/           ← repositorio del backend clonado
  /frontend/          ← todo el código frontend va aquí
  CLAUDE.md
```

### Backend
- Ubicación: `/backend/`
- Repositorio: `https://gitlab.com/federico.gauchat/backend-2026-1-er-cuatrimestre`
- Puerto: **4000**
- Base URL de la API: **`http://localhost:4000/api`**
- Requiere Node.js v16.14.2 o superior
- Gestor de paquetes: **pnpm** (`pnpm install` / `pnpm run dev`)
- Si pnpm no está instalado: `npm install -g pnpm`

### Base de datos
- MySQL, nombre: `lanaylino`
- Importar `backend/Scripts/lanaylino.sql` en phpMyAdmin
- **Ejecutar también `backend/Scripts/scriptTablaCarrito.sql`** — esta tabla no está
  en el script principal y el carrito no funcionará sin ella.
- Credenciales por defecto del `.env` (crear en `/backend/.env`):
  ```
  HOST=localhost
  DATABASE=lanaylino
  USER=root
  PASSWORD=lanaylino
  SECRET=Programacion21erC2025
  ```

### Estructura de carpetas del frontend
```
/frontend/
  index.html
  /css/
  /js/
    /api/        ← funciones de fetch al backend (una por dominio)
    /pages/      ← lógica por pantalla
    /components/ ← header, footer, modales reutilizables
  /assets/
```

---

## 4. API — Endpoints completos

### Formato de respuesta estándar
Todos los endpoints responden con:
```json
{ "codigo": 200, "mensaje": "OK", "payload": [ ... ] }
```
En caso de error: `"codigo": -1`. En caso de error de servidor: HTTP 500.

---

### Autenticación
El token JWT se recibe al hacer login. Se debe guardar en `localStorage`.

**Cómo enviarlo:** en el header `Authorization` con el valor del token directamente,
sin prefijo "Bearer":
```
Authorization: <token>
```

El token expira a los 30 minutos. Si el backend responde `codigo: -1` con mensaje de
token inválido o expirado, redirigir al login y limpiar `localStorage`.

---

### Endpoints sin token

#### Login
```
POST /api/login
Body: { "email": string, "password": string }

Respuesta exitosa (codigo 200):
{
  "codigo": 200,
  "payload": [{ "id_usuario": number, "nombre": string, "apellido": string, "rol": string }],
  "jwt": "<token>"
}
```
Guardar en localStorage: `jwt`, `id_usuario`, `nombre`, `apellido`, `rol`.

#### Obtener productos (catálogo)
```
GET /api/obtenerProductos

Respuesta payload (array):
{
  "idProducto": number,
  "producto": string,       ← nombre del producto
  "descripcion": string,
  "precio": number,
  "genero": string,
  "ulrImagen": string,      ← ATENCIÓN: typo intencional del backend, la clave es "ulrImagen" (sin 'l')
  "idCategoria": number,
  "categoria": string
}
```
Este endpoint no devuelve inventario (talles/colores/stock). Para eso usar
`obtenerDatosProducto`.

#### Obtener datos completos de un producto
```
GET /api/obtenerDatosProducto/:id

Respuesta payload (array de N filas, una por cada entrada de inventario):
{
  "producto": string,
  "descripcion": string,
  "precio": number,
  "genero": string,
  "ulrImagen": string,      ← mismo typo que en obtenerProductos
  "idCategoria": number,
  "categoria": string,
  "talle": string,
  "color": string,
  "stock": number,
  "idInventario": number
}
```
El nombre, descripción, precio e imagen se repiten en cada fila. Los campos que varían
por fila son `talle`, `color`, `stock` e `idInventario`. El frontend debe agrupar las
filas para mostrar un solo producto con múltiples variantes de inventario.

#### Registrar usuario
```
POST /api/registrarUsuario
Body:
{
  "nombre": string,
  "apellido": string,
  "direccion": string,
  "email": string,
  "telefono": string,
  "rol": "usuario",         ← siempre enviar "usuario" en el registro público
  "password": string
}

Respuesta exitosa: { "codigo": 200, "payload": [{ "id_usuario": number }] }
```

---

### Endpoints con token (requieren header Authorization)

#### Obtener categorías
```
GET /api/obtenerCategorias

Respuesta payload: [{ "id_categoria": number, "nombre": string }]
```
> Nota: este endpoint requiere token, por lo que no está disponible para usuarios
> no logueados. Para mostrar el desplegable de categorías en el header a todos los
> usuarios, extraer las categorías únicas del campo `categoria` del resultado de
> `obtenerProductos` (que sí es público).

#### Crear categoría (solo admin)
```
POST /api/crearCategoria
Body: { "nombre": string }
```

#### Crear producto (solo admin)
```
POST /api/cargarProducto
Body:
{
  "nombre": string,
  "descripcion": string,
  "precio": number,
  "genero": string,
  "id_categoria": number,
  "imagen": string          ← URL de la imagen
}

Respuesta exitosa: { "codigo": 200, "payload": [{ "idProducto": number }] }
```

#### Crear inventario para un producto (solo admin)
```
POST /api/crearInventario
Body:
{
  "talle": string,
  "color": string,
  "stock": number,
  "id_producto": number
}
```
Cada combinación talle+color es una fila separada en inventario. Al crear un producto
nuevo, crear una entrada de inventario por cada variante disponible.

#### Modificar stock (solo admin)
```
PUT /api/modificarStock
Body: { "id_inventario": number, "stock": number }
```
> Limitación conocida del backend: no existe endpoint para modificar nombre,
> descripción, precio, género, categoría ni imagen de un producto existente.
> El panel de administración solo puede crear productos y modificar el stock de
> cada variante de inventario. Respetar esta limitación sin workarounds.

#### Favoritos

```
POST /api/agregarFavorito
Body: { "id_producto": number, "id_usuario": number }

GET /api/obtenerFavoritos/:id_usuario
Respuesta payload: [{ "idProducto": number }]
← Solo devuelve IDs. Para mostrar foto, nombre y precio, llamar a
  obtenerDatosProducto por cada idProducto recibido.

DELETE /api/eliminarFavorito
Body: { "id_usuario": number, "id_producto": number }
```

#### Carrito

```
POST /api/agregarACarrito
Body: { "id_inventario": number, "id_usuario": number }
← Se envía id_inventario (no id_producto) para que el carrito registre
  el talle y color exacto que eligió el usuario.

GET /api/obtenerProductosCarrito/:id_usuario
Respuesta payload:
{
  "idCarrito": number,
  "idInventario": number,
  "producto": string,
  "idProducto": number,
  "precio": number,
  "urlImagen": string,    ← aquí SÍ está bien escrito (a diferencia de obtenerProductos)
  "talle": string,
  "color": string
}

DELETE /api/eliminarProductoCarrito
Body: { "id_usuario": number, "id_inventario": number }
```

#### Usuario

```
GET /api/obtenerDatosUsuario/:id

POST /api/modificarUsuario/:id
Body:
{
  "nombre": string,
  "apellido": string,
  "direccion": string,
  "email": string,
  "telefono": string,
  "rol": string,          ← mantener el rol actual del usuario, no modificarlo
  "password": string
}
```

---

## 5. Roles y permisos

El campo `rol` del usuario determina los permisos. Valores posibles: `"usuario"` y
`"admin"`. El rol se recibe en la respuesta del login y debe guardarse en localStorage.

### No logueado
- Ver catálogo, buscar y filtrar productos
- Registrarse o iniciar sesión
- Ver desplegable de categorías (basado en datos de `obtenerProductos`)
- No puede agregar al carrito ni a favoritos
- No puede acceder al panel de administrador

### Logueado (`rol: "usuario"`)
- Todo lo anterior
- Agregar productos al carrito y a favoritos
- Ver y editar sus datos de usuario

### Administrador (`rol: "admin"`)
- Todo lo anterior
- Acceder al panel "Gestionar productos" (botón visible solo para admin en el header)
- Crear productos con sus entradas de inventario
- Modificar stock de variantes de inventario existentes
- Crear categorías

Validar permisos antes de mostrar cualquier acción restringida. No depender solo de
ocultar elementos en el HTML: verificar `rol` desde localStorage antes de cada
operación sensible.

---

## 6. Interfaz global

### Header (visible siempre)
- Nombre de la empresa centrado
- Buscador de productos por nombre (busca al presionar Enter o botón buscar)
- Icono de favoritos (redirige a sección de favoritos)
- Desplegable de categorías: "Todos los productos" + una opción por cada categoría
- Botón login/logout: si no logueado → pantalla de login; si logueado → cierra sesión
- Botón carrito
- Botón datos de usuario (visible solo si logueado)
- Botón "Gestionar productos" (visible solo si `rol === "admin"`)
- Toggle modo claro/oscuro (en el lado derecho del header)

### Footer
- Datos de contacto (email, WhatsApp, teléfono)
- Redes sociales
- Créditos del equipo desarrollador

---

## 7. Catálogo y productos

### Vista catálogo
- Filtros: género, categoría, color
- Los colores disponibles se extraen de los datos de inventario (llamar a
  `obtenerDatosProducto` o derivar de los productos cargados)
- Cada tarjeta muestra: foto, nombre, precio, botón agregar al carrito

### Vista detalle de producto
Datos obtenidos de `GET /api/obtenerDatosProducto/:id` (múltiples filas → agrupar):
- Foto (`ulrImagen`)
- Nombre, descripción, precio
- Selector de talle (los distintos `talle` del array)
- Color (el `color` correspondiente a la variante seleccionada)
- Stock disponible de la variante seleccionada
- Si `stock === 0`: mostrar "Sin stock" y deshabilitar el botón agregar al carrito
- Botón agregar al carrito (solo si logueado y hay stock)
- Visualizador de cuotas: opciones 1, 3, 6, 9, 12. Mostrar el valor de cada cuota
  según la opción elegida (precio / n cuotas, sin interés simulado)

Al agregar al carrito, enviar el `idInventario` de la variante seleccionada.

---

## 8. Favoritos

Datos obtenidos de `obtenerFavoritos` (devuelve solo IDs) + `obtenerDatosProducto`
por cada ID:
- Foto, nombre, precio
- Botón eliminar favorito
- Click en el producto → ir a vista detalle del producto

---

## 9. Carrito y pago

### Carrito
Datos de `obtenerProductosCarrito`:
- Foto (`urlImagen`), nombre, talle, color, precio
- Total calculado en frontend
- Botón eliminar por producto
- Botón "Ir a pagar"

### Pantalla de pago
- Listado de productos con precio unitario
- Total
- Select de método de pago: transferencia, débito, crédito
- Si débito o crédito: mostrar campos número de tarjeta, fecha de vencimiento,
  nombre en la tarjeta
- Botón "Pagar" habilitado solo cuando todos los campos requeridos estén completos
- Al confirmar: mostrar mensaje "Pago aprobado con éxito"
- No realizar ninguna llamada al backend ni transacción real

---

## 10. Registro y login

### Registro
- Campos: nombre, apellido, dirección, teléfono, email, contraseña
- Enviar siempre `rol: "usuario"` al backend
- Redirigir al login tras registro exitoso

### Login
- Campos: email, contraseña
- Guardar en localStorage tras respuesta exitosa: `jwt`, `id_usuario`, `nombre`,
  `apellido`, `rol`
- Redirigir al catálogo

### Datos de usuario
- Mostrar datos actuales (llamar a `obtenerDatosUsuario/:id`)
- Formulario editable para modificar todos los campos
- Al guardar, enviar el `rol` actual sin modificarlo

---

## 11. Panel de administración (solo `rol: "admin"`)

### Crear producto
1. Formulario con: nombre, descripción, género, categoría (select con datos de
   `obtenerCategorias`), imagen (URL), precio
2. Al guardar: llamar a `cargarProducto` → obtener `idProducto` del response
3. Por cada variante (talle + color + stock): llamar a `crearInventario` con el
   `idProducto` recibido
4. Permitir agregar múltiples variantes antes de confirmar

### Gestionar productos existentes
- Listar productos desde `obtenerProductos`
- Buscador por nombre (filtrado en frontend)
- Al seleccionar un producto: mostrar sus variantes de inventario via
  `obtenerDatosProducto/:id`
- Para cada variante: campo editable de stock + botón guardar que llama a
  `modificarStock`
- Limitación: no es posible modificar nombre, descripción, precio, género,
  categoría ni imagen (el backend no tiene endpoint para eso)

### Crear categoría
- Formulario simple con campo nombre
- Llamar a `crearCategoria`

---

## 12. Estilo visual

### Paleta de colores
| Variable             | Valor     |
|----------------------|-----------|
| Fondo claro          | `#F7F1E8` |
| Fondo secundario     | `#E9DDCF` |
| Color principal      | `#8B6B4F` |
| Color de apoyo       | `#A67C52` |
| Texto principal      | `#2E2A27` |
| Texto secundario     | `#6B625B` |
| Acento oscuro        | `#1F1B18` |
| Acento suave         | `#C9A77D` |

### Criterios
- Diseño limpio, moderno, cálido y elegante (identidad de marca Lana & Lino)
- Buena jerarquía visual, espaciado consistente
- Modo claro y modo oscuro: todos los colores deben adaptarse correctamente a ambos
- Usar **Lucide Icons** para todos los iconos, cargado via CDN:
  ```html
  <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.min.js"></script>
  ```
  Inicializar con `lucide.createIcons()` al final de cada página.
  Referencia de iconos disponibles: https://lucide.dev/icons/
- Sin emojis en ningún elemento de la interfaz

---

## 13. Consideraciones de implementación

- Priorizar claridad y mantenibilidad sobre optimización prematura
- Separar responsabilidades: lógica de API en `/js/api/`, lógica de UI en `/js/pages/`
  y `/js/components/`
- Reutilizar componentes (header, footer, tarjeta de producto, modal)
- El token expira en 30 minutos. Manejar la expiración con gracia (redirigir al login)
- `obtenerProductos` devuelve el campo con typo `ulrImagen`. Normalizar este campo
  al recibir la respuesta para no propagar el typo por todo el código:
  ```js
  const imagen = producto.ulrImagen;
  ```
- `obtenerFavoritos` solo devuelve IDs. La pantalla de favoritos requiere N llamadas
  adicionales a `obtenerDatosProducto`. Manejar esto con `Promise.all` para no
  hacer llamadas secuenciales
- Al registrar un usuario, siempre enviar `rol: "usuario"`. Nunca exponer la
  posibilidad de registrarse como admin desde el formulario público
- El carrito usa `id_inventario` (no `id_producto`) para registrar la variante exacta
  (talle y color) que eligió el usuario
