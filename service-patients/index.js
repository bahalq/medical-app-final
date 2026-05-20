const express = require('express');
const mongoose = require('mongoose');
const { verifyToken } = require('./middleware/auth');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3004;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/patients_db';

const patientSchema = new mongoose.Schema({
  nom: { type: String, required: true },
  prenom: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  dateNaissance: { type: String },
  telephone: { type: String },
  adresse: { type: String },
  groupeSanguin: { type: String, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', ''] },
  antecedents: [String],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const Patient = mongoose.model('Patient', patientSchema);

const connectDB = async () => {
  for (let i = 0; i < 10; i++) {
    try {
      await mongoose.connect(MONGO_URI);
      console.log('Patients Service: MongoDB connected');
      return;
    } catch (err) {
      console.log(`MongoDB retry ${i + 1}/10...`);
      await new Promise(r => setTimeout(r, 3000));
    }
  }
  process.exit(1);
};

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'patients' }));

app.use(verifyToken);

app.get('/api/patients', async (req, res) => {
  try {
    const patients = await Patient.find().sort({ createdAt: -1 });
    res.json({ success: true, count: patients.length, data: patients });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/api/patients/:id', async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) return res.status(404).json({ success: false, message: 'Patient non trouvé' });
    res.json({ success: true, data: patient });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/patients', async (req, res) => {
  try {
    const { nom, prenom, email } = req.body;
    if (!nom || !prenom || !email) {
      return res.status(400).json({ success: false, message: 'Champs requis: nom, prenom, email' });
    }
    const patient = await Patient.create(req.body);
    res.status(201).json({ success: true, message: 'Patient créé', data: patient });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ success: false, message: 'Email déjà utilisé' });
    res.status(500).json({ success: false, message: err.message });
  }
});

app.put('/api/patients/:id', async (req, res) => {
  try {
    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: new Date() },
      { new: true, runValidators: true }
    );
    if (!patient) return res.status(404).json({ success: false, message: 'Patient non trouvé' });
    res.json({ success: true, message: 'Patient modifié', data: patient });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.delete('/api/patients/:id', async (req, res) => {
  try {
    const patient = await Patient.findByIdAndDelete(req.params.id);
    if (!patient) return res.status(404).json({ success: false, message: 'Patient non trouvé' });
    res.json({ success: true, message: 'Patient supprimé' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

connectDB().then(() => {
  app.listen(PORT, () => console.log(`Patients Service running on port ${PORT}`));
});
