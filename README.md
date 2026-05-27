# Lana & Lino — E-commerce de Indumentaria

Sitio web de ventas online para **Lana & Lino**. Incluye catálogo público, carrito de
compras, favoritos, pago simulado, gestión de perfil y panel de administración.

---

## Tecnologías utilizadas

### Backend
| Tecnología | Versión | Rol |
|---|---|---|
| Node.js | ≥ 16.14.2 | Runtime |
| Express | 5.x | Framework HTTP |
| Babel / babel-node | 7.x | Transpilación ES6+ |
| Nodemon | 3.x | Hot-reload en desarrollo |
| jsonwebtoken | 9.x | Autenticación JWT (expira 30 min) |
| promise-mysql | 5.2.0 | Conector MySQL |
| dotenv | 16.x | Variables de entorno |

### Frontend
| Tecnología | Notas |
|---|---|
| HTML5 / CSS3 / JavaScript puro | Sin frameworks ni librerías |
| ES6 Modules (`type="module"`) | Arquitectura MPA — un `.html` por pantalla |
| CSS Custom Properties | Sistema de theming claro/oscuro |
| Lucide Icons (CDN) | Únicos iconos permitidos en la interfaz |
| Google Fonts (Inter + Playfair Display) | Tipografía |
| Node.js (`dev-server.cjs`) | Servidor de desarrollo con proxy a la API |

### Base de datos
| Tecnología | Notas |
|---|---|
| MySQL 8.x | Autenticación `mysql_native_password` requerida |
| WampServer 3.x | Servidor local (MySQL en puerto 3308 por defecto) |

---

## Estructura del proyecto

```
/tp-lanaylino/
├── backend/                          ← Backend Express (no modificar)
│   ├── src/
│   │   ├── index.js                  ← Punto de entrada
│   │   ├── controllers/              ← Lógica de negocio
│   │   └── routes/                   ← Definición de endpoints
│   ├── Scripts/
│   │   ├── lanaylino.sql             ← Schema + datos iniciales
│   │   └── scriptTablaCarrito.sql    ← Tabla carrito (importar por separado)
│   ├── .env                          ← Variables de entorno (no commitear)
│   ├── .env.example                  ← Plantilla de variables de entorno
│   └── package.json
│
├── frontend/
│   ├── index.html                    ← Catálogo principal (home)
│   ├── producto.html                 ← Detalle de producto (?id=N)
│   ├── favoritos.html
│   ├── carrito.html
│   ├── pago.html                     ← Checkout simulado
│   ├── login.html
│   ├── registro.html
│   ├── perfil.html
│   ├── admin.html                    ← Panel de admin (requiere rol="admin")
│   ├── dev-server.cjs                ← Servidor de desarrollo + proxy API
│   ├── css/
│   │   ├── tokens.css                ← Variables CSS (paleta, tipografía, espaciado)
│   │   ├── base.css                  ← Reset + estilos globales
│   │   ├── components.css            ← Header, footer, cards, modal, toast, forms
│   │   └── pages.css                 ← Estilos específicos por pantalla
│   ├── js/
│   │   ├── api/
│   │   │   ├── client.js             ← Wrapper fetch: auth, errores, normalización
│   │   │   ├── auth.api.js           ← login, registrarUsuario
│   │   │   ├── productos.api.js      ← obtenerProductos, obtenerDatosProducto, etc.
│   │   │   ├── categorias.api.js     ← obtenerCategorias, crearCategoria
│   │   │   ├── favoritos.api.js      ← obtener, agregar, eliminar favorito
│   │   │   ├── carrito.api.js        ← obtener, agregar, eliminar del carrito
│   │   │   └── usuarios.api.js       ← obtenerDatosUsuario, modificarUsuario
│   │   ├── components/
│   │   │   ├── header.js             ← Header dinámico según sesión y rol
│   │   │   ├── footer.js
│   │   │   ├── product-card.js       ← Tarjeta de producto reutilizable
│   │   │   ├── modal.js              ← Modal genérico
│   │   │   ├── toast.js              ← Notificaciones no intrusivas
│   │   │   ├── auth-guard.js         ← isLogged(), getUser(), requireAdmin()
│   │   │   ├── auth-modal.js         ← Modal de login/registro inline
│   │   │   └── theme.js              ← Toggle claro/oscuro + persistencia
│   │   ├── pages/
│   │   │   ├── catalogo.js
│   │   │   ├── producto.js
│   │   │   ├── favoritos.js
│   │   │   ├── carrito.js
│   │   │   ├── pago.js
│   │   │   ├── login.js
│   │   │   ├── registro.js
│   │   │   ├── perfil.js
│   │   │   └── admin.js
│   │   └── utils/
│   │       └── format.js             ← formatPrice, escapeHTML, imageOrPlaceholder
│   └── assets/
│       └── placeholder.svg
│
├── CLAUDE.md                         ← Especificación completa del proyecto
└── README.md
```

---

## Requisitos previos

- **Node.js** v16.14.2 o superior
- **pnpm** (`npm install -g pnpm`) o **npm**
- **WampServer** (o cualquier instalación de MySQL 8.x)
- **phpMyAdmin** para importar los scripts SQL

---

## Instalación y puesta en marcha

### 1. Configurar MySQL

#### 1.1 Habilitar `mysql_native_password`

El conector `promise-mysql@5.2.0` no soporta el método de autenticación por defecto
de MySQL 8.x (`caching_sha2_password`). Es necesario forzar el método clásico.

Abrir el archivo `my.ini` de WampServer (habitualmente en
`C:\wamp64\bin\mysql\mysql8.x.x\`) y agregar bajo la sección `[wampmysqld64]`:

```ini
default_authentication_plugin=mysql_native_password
```

Reiniciar el servicio MySQL desde la bandeja de WampServer.

#### 1.2 Redirigir el puerto (solo si WampServer usa el puerto 3308)

Si WampServer está configurado en el puerto 3308 (para evitar conflicto con otra
instalación de MySQL), el backend — que usa el puerto 3306 por defecto — no podrá
conectarse. Ejecutar el siguiente comando **una sola vez** como Administrador en
PowerShell:

```powershell
netsh interface portproxy add v4tov4 listenport=3306 listenaddress=127.0.0.1 connectport=3308 connectaddress=127.0.0.1
```

Para verificar que quedó activo:

```powershell
netsh interface portproxy show all
```

Para eliminar la regla si ya no es necesaria:

```powershell
netsh interface portproxy delete v4tov4 listenport=3306 listenaddress=127.0.0.1
```

#### 1.3 Crear la base de datos e importar los scripts

1. Abrir **phpMyAdmin** (`http://localhost/phpmyadmin`)
2. Crear una base de datos llamada `lanaylino`
3. Importar `backend/Scripts/lanaylino.sql`
4. Importar `backend/Scripts/scriptTablaCarrito.sql` (tabla de carrito — necesaria
   para que el carrito funcione; no está incluida en el script principal)
5. *(Opcional)* Importar `backend/Scripts/seed_datos_prueba.sql` para cargar
   categorías, 10 productos con variantes de inventario y los usuarios de prueba
   (admin + usuario regular)

### 2. Configurar el backend

Crear el archivo `backend/.env` copiando la plantilla:

```bash
cp backend/.env.example backend/.env
```

Editar el archivo si las credenciales de MySQL difieren de los valores por defecto.

Instalar dependencias:

```bash
cd backend
pnpm install
```

> Si pnpm no está instalado: `npm install -g pnpm`

### 3. Iniciar el backend

Desde la carpeta `backend/`, ejecutar directamente con nodemon y babel-node (evita
el problema de aprobación de scripts de pnpm v11+):

**Windows PowerShell:**
```powershell
cd backend
./node_modules/.bin/nodemon --exec "./node_modules/.bin/babel-node --presets=@babel/preset-env" src/index.js
```

El backend queda disponible en `http://localhost:4000`.

Para verificar que funciona:
```powershell
Invoke-WebRequest -Uri http://localhost:4000/api/obtenerProductos | Select-Object -ExpandProperty Content
```

### 4. Iniciar el servidor de desarrollo del frontend

En otra terminal, desde la carpeta `frontend/`:

```bash
node dev-server.cjs
```

O desde la raíz del proyecto:

```bash
node frontend/dev-server.cjs
```

El sitio queda disponible en **`http://127.0.0.1:5500`**.

> El servidor de desarrollo es necesario porque el backend no tiene CORS habilitado.
> Sirve los archivos estáticos del frontend y proxea todas las peticiones `/api/*`
> al backend en `:4000`, de modo que navegador y API comparten el mismo origen.

---

## Credenciales de prueba

Disponibles después de importar `backend/Scripts/seed_datos_prueba.sql`.

### Administrador
| Campo | Valor |
|---|---|
| Email | `admin@lanaylino.com` |
| Contraseña | `admin1234` |

### Usuario regular
| Campo | Valor |
|---|---|
| Email | `usuario@lanaylino.com` |
| Contraseña | `usuario1234` |

> También es posible registrar un nuevo usuario desde `http://127.0.0.1:5500/registro.html`.

---

## Funcionalidades

| Pantalla | URL | Acceso |
|---|---|---|
| Catálogo | `/` o `/index.html` | Público |
| Detalle de producto | `/producto.html?id=N` | Público |
| Favoritos | `/favoritos.html` | Requiere login |
| Carrito | `/carrito.html` | Requiere login |
| Pago simulado | `/pago.html` | Requiere login |
| Login | `/login.html` | Público |
| Registro | `/registro.html` | Público |
| Perfil | `/perfil.html` | Requiere login |
| Administración | `/admin.html` | Requiere `rol="admin"` |

---

## Notas técnicas

- **Token JWT**: expira a los 30 minutos. Al expirar, la siguiente llamada autenticada
  redirige automáticamente a `/login.html` y limpia `localStorage`.
- **Campo `ulrImagen`**: el backend devuelve el campo con este typo intencional.
  `client.js` lo normaliza a `imagen` al recibir la respuesta para no propagar el
  error por todo el frontend.
- **Carrito con múltiples unidades**: el backend guarda una fila por cada
  `agregarACarrito`. El frontend agrupa las filas por `idInventario` y muestra la
  cantidad acumulada. Al eliminar, borra todas las filas de esa variante.
- **Categorías en el header**: `obtenerCategorias` requiere token JWT. Para mostrar
  el desplegable a usuarios no logueados, las categorías se derivan del campo
  `categoria` de `obtenerProductos` (endpoint público), cacheadas en `sessionStorage`.
- **Modo oscuro**: respeta `prefers-color-scheme` en la primera visita. La elección
  manual se persiste en `localStorage` y se aplica en todas las pantallas.
