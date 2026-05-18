require('dotenv').config();
process.env.JWT_SECRET = process.env.JWT_SECRET || 'secret_dev';
process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'secret_dev';
const express = require('express');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const passport = require('passport');
const path = require('path');

const db = require('./config/db');
const configurePassport = require('./config/passport');
const authRoutes = require('./routes/auth');
const jwtAuth = require('./middlewares/jwtAuth');
const roleAuth = require('./middlewares/roleAuth');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
// Serve static assets from /public
app.use(express.static(path.join(__dirname, 'public')));

// DB
db.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/authdb').catch(err => {
  console.error('Mongo connection error', err);
  process.exit(1);
});

// Sessions
app.use(session({
  secret: process.env.SESSION_SECRET || 'secret_dev',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: process.env.MONGO_URI || 'mongodb://localhost:27017/authdb' }),
  cookie: { maxAge: 24*60*60*1000, httpOnly: true, sameSite: 'Lax', secure: process.env.NODE_ENV === 'production' }
}));

// Passport
app.use(passport.initialize());
app.use(passport.session());
configurePassport();

// Routes
app.use(authRoutes);

// Protected example
app.get('/api/v1/profile', jwtAuth, (req,res) => {
  const user = req.user || req.userFromJwt;
  res.json({ id: user._id || user.userId, email: user.email || null, role: user.role || user.role });
});

app.get('/api/v1/admin', jwtAuth, roleAuth('admin'), (req,res) => {
  res.json({ message: 'Bienvenido admin' });
});

// Session info
app.get('/api/v1/session', (req,res) => {
  if (!req.session) return res.status(204).end();
  res.json({ id: req.sessionID, user: req.session.passport?.user || null, cookie: req.session.cookie });
});

app.get('/welcome', (req,res) => res.sendFile(path.join(__dirname, 'public', 'welcome.html')));

// Serve index.html for convenience
app.get('/', (req,res) => res.sendFile(path.join(__dirname, 'index.html')));

const port = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(port, () => console.log(`Server running on http://localhost:${port}`));
}

module.exports = app;
