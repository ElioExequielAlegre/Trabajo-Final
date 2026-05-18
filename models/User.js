const mongoose = require('mongoose');

const GithubSchema = new mongoose.Schema({
  id: String
}, { _id: false });

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String },
  provider: { type: String, default: 'local' },
  github: GithubSchema,
  role: { type: String, enum: ['user','admin'], default: 'user' },
  tokenVersion: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);
