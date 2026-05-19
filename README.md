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

`config/db.js` conecta con MongoDB usando `mongoose` y se utiliza desde `app.js`:

```js
const mongoose = require('mongoose');
const connect = async (uri) => {
  await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
};
module.exports = { connect };
```

En `app.js` se invoca con:

```js
db.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/authdb').catch(err => {
  console.error('Mongo connection error', err);
  process.exit(1);
});
```

### 3.2 Sesiones y Passport

`app.js` configura la sesión con `connect-mongo`, habilita `httpOnly` y `sameSite: 'Lax'`, y carga Passport:

```js
app.use(session({
  secret: process.env.SESSION_SECRET || 'secret_dev',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: process.env.MONGO_URI || 'mongodb://localhost:27017/authdb' }),
  cookie: {
    maxAge: 24*60*60*1000,
    httpOnly: true,
    sameSite: 'Lax',
    secure: process.env.NODE_ENV === 'production'
  }
}));

app.use(passport.initialize());
app.use(passport.session());
configurePassport();
```

### 3.3 Controladores de autenticación

`controllers/authController.js` maneja registro, login, logout y perfil.

```js
exports.register = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Faltan datos' });

  const existing = await User.findOne({ email });
  if (existing) return res.status(409).json({ message: 'Email ya registrado' });

  const hash = await bcrypt.hash(password, 10);
  const user = await User.create({ email, password: hash });
  res.status(201).json({ id: user._id, email: user.email });
};

exports.loginCallback = (req, res) => {
  const user = req.user;
  const secret = process.env.JWT_SECRET || 'secret_dev';
  const token = jwt.sign(
    { userId: user._id, role: user.role, tokenVersion: user.tokenVersion },
    secret,
    { expiresIn: '1h' }
  );

  res.cookie('authToken', token, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60*60*1000
  });
  res.json({ token });
};

exports.logout = async (req, res) => {
  const user = req.user || req.userFromJwt;
  if (user && user._id) {
    await User.findByIdAndUpdate(user._id, { $inc: { tokenVersion: 1 } });
  }
  req.logout?.();
  req.session?.destroy(err => {
    res.clearCookie('connect.sid');
    res.clearCookie('authToken');
    return res.json({ message: 'Sesión finalizada' });
  });
};

exports.getProfile = (req, res) => {
  const user = req.user || req.userFromJwt;
  if (!user) return res.status(401).json({ message: 'No autenticado' });
  res.json({ id: user._id, email: user.email, role: user.role });
};
```

### 3.4 Middleware JWT

`middlewares/jwtAuth.js` valida la cookie o el `Authorization: Bearer` y comprueba `tokenVersion`:

```js
module.exports = async function jwtAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.split(' ')[1] : req.cookies?.authToken;
  if (!token) return res.status(401).json({ message: 'No autenticado' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.userId).select('-password tokenVersion');
    if (!user) return res.status(401).json({ message: 'Usuario no existe' });
    if (payload.tokenVersion !== user.tokenVersion) return res.status(401).json({ message: 'Token revocado' });

    req.userFromJwt = { userId: payload.userId, role: payload.role, tokenVersion: payload.tokenVersion };
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token inválido o expirado' });
  }
};
```

### 3.5 Estrategias Passport

`strategies/localStrategy.js` valida correo y contraseña con `bcrypt`:

```js
passport.use(new LocalStrategy({ usernameField: 'email' },
  async (email, password, done) => {
    const user = await User.findOne({ email });
    if (!user) return done(null, false, { message: 'Credenciales inválidas' });
    if (!user.password) return done(null, false, { message: 'Use OAuth' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return done(null, false, { message: 'Credenciales inválidas' });
    return done(null, user);
  }
));
```

`strategies/githubStrategy.js` crea un usuario si no existe y lo guarda como OAuth:

```js
passport.use(new GitHubStrategy({
  clientID: process.env.GITHUB_ID,
  clientSecret: process.env.GITHUB_SECRET,
  callbackURL: process.env.GITHUB_CALLBACK
}, async (accessToken, refreshToken, profile, done) => {
  let user = await User.findOne({ 'github.id': profile.id });
  if (!user) {
    user = await User.create({
      email: profile.emails?.[0]?.value || `${profile.username}@github`,
      provider: 'github',
      github: { id: profile.id }
    });
  }
  done(null, user);
}));
```

### 3.6 Rutas expuestas

`routes/auth.js` expone los endpoints de registro, login, OAuth de GitHub y logout.

También hay rutas de apoyo en `app.js` para perfil, admin, sesión y la UI de bienvenida.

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

Se confirmó el arranque correcto del servidor en `http://localhost:3000`.

```bash
npm start
```

Salida de consola:

```text
> auth-hybrid-project@1.0.0 start
> node app.js

Server running on http://localhost:3000
```

### 5.2 Ejecución de tests

Las pruebas automáticas de autenticación local se ejecutaron con éxito.

```bash
npm test
```

Salida de consola:

```text
> auth-hybrid-project@1.0.0 test
> cross-env NODE_ENV=test jest --runInBand

PASS  tests/auth.test.js
  Auth routes
    √ Register user (242 ms)
    √ Login returns token and cookie (103 ms)

Test Suites: 1 passed, 1 total
Tests:       2 passed, 2 total
Time:        2.892 s
Jest did not exit one second after the test run has completed.
```

### 5.3 Usuario de prueba

Se creó y probó el usuario:

- Correo: `pruebalogin@gmail.com`
- Contraseña: `prueba123`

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
