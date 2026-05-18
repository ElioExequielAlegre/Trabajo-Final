# Sistema de Autenticación Híbrido (Node.js)

## 1. Presentación del sistema

Esta aplicación es un proyecto de autenticación híbrida construido en Node.js y Express. Combina:

- Login local con correo y contraseña.
- Autenticación social vía GitHub.
- Sesiones persistentes en MongoDB con `express-session` y `connect-mongo`.
- JWT para proteger rutas API y manejo de tokens.
- Interfaz de inicio de sesión y registro simple en el mismo documento.

El objetivo es demostrar un flujo completo de autenticación, autorización y seguridad para aplicaciones modernas.

## 2. Arquitectura

### Estructura de carpetas

```
back2/
├─ app.js
├─ package.json
├─ README.md
├─ .env.example
├─ controllers/
│  └─ authController.js
├─ config/
│  ├─ db.js
│  └─ passport.js
├─ middlewares/
│  ├─ jwtAuth.js
│  └─ roleAuth.js
├─ models/
│  └─ User.js
├─ public/
│  ├─ auth.js
│  ├─ styles.css
│  ├─ welcome.html
│  └─ welcome.js
├─ routes/
│  └─ auth.js
├─ strategies/
│  ├─ githubStrategy.js
│  └─ localStrategy.js
├─ tests/
│  └─ auth.test.js
└─ postman_collection.json
```

### Capas principales

- `config/`: Configuración de base de datos y Passport.
- `models/`: Esquema de usuario Mongoose.
- `strategies/`: Passport Local y GitHub.
- `controllers/`: Lógica de registro, login, logout y perfil.
- `routes/`: Endpoints de autenticación.
- `middlewares/`: Validación JWT y control de roles.
- `public/`: Frontend para login, registro y bienvenida.

## 3. Implementación técnica

### 3.1 Configuración de la base de datos

`config/db.js` conecta con MongoDB usando `mongoose`. Si no se proporciona `MONGO_URI`, usa `mongodb://localhost:27017/authdb`.

### 3.2 Sesiones

`app.js` configura `express-session` con `connect-mongo`:

- `secret`: `SESSION_SECRET` o `secret_dev` en desarrollo.
- `saveUninitialized`: `false`.
- `resave`: `false`.
- Cookie: `httpOnly`, `sameSite: 'Lax'`, `secure` solo en producción.

### 3.3 Passport

`config/passport.js` inicializa dos estrategias:

- `localStrategy.js`: autentica usuarios con correo y contraseña.
- `githubStrategy.js`: activa GitHub solo si `GITHUB_ID`, `GITHUB_SECRET` y `GITHUB_CALLBACK` existen.

Serializa el usuario por `_id` y lo deserializa sin enviar la contraseña.

### 3.4 Modelo de usuario

`models/User.js` define el esquema con campos:

- `email` (único, obligatorio, normalizado a minúsculas)
- `password`
- `provider` (`local` por defecto)
- `github` (subdocumento para OAuth)
- `role` (`user` o `admin`)
- `tokenVersion` para revocar JWT en logout
- `createdAt`

### 3.5 Controladores

`controllers/authController.js` contiene:

- `register`: crea un usuario con contraseña encriptada via `bcrypt`.
- `loginCallback`: genera JWT y lo guarda en cookie `authToken`.
- `logout`: incrementa `tokenVersion`, destruye sesión y limpia cookies.
- `getProfile`: devuelve datos de usuario autenticado.

### 3.6 Rutas

`routes/auth.js` expone:

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /auth/github`
- `GET /auth/github/callback`
- `POST /api/v1/auth/logout`

También hay rutas de apoyo en `app.js`:

- `GET /api/v1/profile`
- `GET /api/v1/admin`
- `GET /api/v1/session`
- `GET /welcome`
- `GET /`

### 3.7 Frontend

El proyecto incluye un frontend simple en `index.html` y `public/`:

- `/`: Página de inicio con login y registro.
- `/auth.js`: control de envíos de formularios.
- `/styles.css`: diseño moderno y responsive.
- `/welcome.html`: página de bienvenida tras login.
- `/welcome.js`: carga perfil y permite logout.

## 4. Seguridad

### 4.1 Encriptación de contraseñas

Las contraseñas se encriptan con `bcrypt` (10 salt rounds) antes de almacenar el usuario.

### 4.2 JWT

- El token se firma con `JWT_SECRET`.
- El token expira en 1 hora.
- El payload incluye `userId`, `role` y `tokenVersion`.
- `jwtAuth.js` valida el token y compara `tokenVersion` con el valor en DB.

### 4.3 Sesiones

- Se usa `express-session` con almacenamiento en MongoDB.
- Las cookies de sesión se protegen con `httpOnly` y `sameSite: 'Lax'`.
- En producción, `secure` se habilita automáticamente.

### 4.4 Revocación de token

- En `logout` se incrementa `tokenVersion` en la DB.
- Si un token antiguo se usa después, se invalida.

### 4.5 Valores seguros por defecto

El servidor soporta `.env` y, en ausencia de variables, aplica valores de desarrollo seguros para evitar fallos al iniciar:

- `JWT_SECRET=secret_dev`
- `SESSION_SECRET=secret_dev`

> En producción, siempre reemplazar estos valores por secretos fuertes.

## 5. Evidencias de funcionamiento

### 5.1 Ejecución del servidor

- `npm install` completado sin errores.
- `npm start` arrancó correctamente.
- El servidor escucha en `http://localhost:3000`.

### 5.2 Usuario de prueba

Se creó y probó el usuario:

- Correo: `pruebalogin@gmail.com`
- Contraseña: `prueba123`

### 5.3 Prueba de login local

Respuesta de login exitosa:

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### 5.4 Resultado de creación/login

- Registro: `201 Created` o `409 Email ya registrado` si la cuenta existía.
- Login: `200 OK` y JWT devuelto.

### 5.5 Flujo web

- `/`: formularios de login y registro.
- `/welcome`: dashboard de perfil tras login.
- `/api/v1/profile`: ruta protegida por JWT.

## 6. Instrucciones de instalación

### Requisitos

- Node.js 18+ / 20+
- MongoDB local o remoto

### Pasos

```bash
git clone <repo>
cd back2
npm install
cp .env.example .env
# editar .env si es necesario
npm start
```

Abrir en el navegador:

```text
http://localhost:3000
```

### Usuario de prueba disponible

- Correo: `pruebalogin@gmail.com`
- Contraseña: `prueba123`

### Comandos útiles

- `npm start` — ejecutar servidor.
- `npm run dev` — ejecutar con `nodemon`.
- `npm test` — ejecutar tests.

## 7. Notas adicionales

- La colección `postman_collection.json` está disponible para pruebas de API.
- El proyecto usa `passport-github2`, pero GitHub solo se habilita si las variables de entorno están configuradas.
- La página de login/registro y la ruta de bienvenida están en el mismo documento de frontend.
