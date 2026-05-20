const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3003;
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/users_db';

// User schema
const userSchema = new mongoose.Schema({
  nom: { type: String, required: true },
  prenom: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'medecin', 'patient'], default: 'patient' },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

// Connect to MongoDB with retry
const connectDB = async () => {
  for (let i = 0; i < 10; i++) {
    try {
      await mongoose.connect(MONGO_URI);
      console.log('Auth Service: MongoDB connected');
      return;
    } catch (err) {
      console.log(`MongoDB connection attempt ${i + 1} failed, retrying in 3s...`);
      await new Promise(r => setTimeout(r, 3000));
    }
  }
  process.exit(1);
};

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'auth', port: PORT });
});

// POST /register
app.post('/register', async (req, res) => {
  try {
    const { nom, prenom, email, password, role } = req.body;
    if (!nom || !prenom || !email || !password) {
      return res.status(400).json({ success: false, message: 'Champs requis: nom, prenom, email, password' });
    }
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email déjà utilisé' });
    }
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ nom, prenom, email, password: hashed, role: role || 'patient' });
    res.status(201).json({
      success: true,
      message: 'Utilisateur créé',
      data: { id: user._id, email: user.email, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /login
app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email et password requis' });
    }
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Identifiants invalides' });
    }
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Identifiants invalides' });
    }
    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );
    res.json({
      success: true,
      message: 'Connexion réussie',
      data: {
        token,
        expiresIn: JWT_EXPIRES_IN,
        user: { id: user._id, nom: user.nom, prenom: user.prenom, email: user.email, role: user.role }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /verify (for internal use by other services)
app.post('/verify', (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ success: false, message: 'Token requis' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    res.json({ success: true, data: decoded });
  } catch (err) {
    res.status(401).json({ success: false, message: 'Token invalide ou expiré' });
  }
});

connectDB().then(() => {
  app.listen(PORT, () => console.log(`Auth Service running on port ${PORT}`));
});
