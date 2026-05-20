const express = require('express');
const mongoose = require('mongoose');
const amqp = require('amqplib');
const { verifyToken } = require('./middleware/auth');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/rendezvous_db';
const RABBITMQ_URI = process.env.RABBITMQ_URI || 'amqp://localhost:5672';
const QUEUE = 'rendezvous_queue';

let channel = null;

const rdvSchema = new mongoose.Schema({
  idPatient: { type: Number, required: true },
  nomPatient: { type: String, required: true },
  medecin: { type: String, required: true },
  date: { type: String, required: true },
  heure: { type: String, required: true },
  statut: { type: String, enum: ['planifié', 'confirmé', 'annulé', 'terminé'], default: 'planifié' },
  createdBy: { type: String },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const Rendezvous = mongoose.model('Rendezvous', rdvSchema);

const connectDB = async () => {
  for (let i = 0; i < 10; i++) {
    try {
      await mongoose.connect(MONGO_URI);
      console.log('Rendezvous Service: MongoDB connected');
      return;
    } catch (err) {
      console.log(`MongoDB retry ${i + 1}/10...`);
      await new Promise(r => setTimeout(r, 3000));
    }
  }
  process.exit(1);
};

const connectRabbitMQ = async () => {
  for (let i = 0; i < 15; i++) {
    try {
      const conn = await amqp.connect(RABBITMQ_URI);
      channel = await conn.createChannel();
      await channel.assertQueue(QUEUE, { durable: true });
      console.log('Rendezvous Service: RabbitMQ connected');
      return;
    } catch (err) {
      console.log(`RabbitMQ retry ${i + 1}/15...`);
      await new Promise(r => setTimeout(r, 4000));
    }
  }
  console.log('RabbitMQ unavailable - continuing without messaging');
};

const publish = (event, data) => {
  if (!channel) return;
  const msg = JSON.stringify({ event, data, timestamp: new Date() });
  channel.sendToQueue(QUEUE, Buffer.from(msg), { persistent: true });
};

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'rendezvous' }));

app.use(verifyToken);

app.get('/api/rendezvous', async (req, res) => {
  try {
    const rdvs = await Rendezvous.find().sort({ createdAt: -1 });
    res.json({ success: true, count: rdvs.length, data: rdvs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/api/rendezvous/:id', async (req, res) => {
  try {
    const rdv = await Rendezvous.findById(req.params.id);
    if (!rdv) return res.status(404).json({ success: false, message: 'Rendez-vous non trouvé' });
    res.json({ success: true, data: rdv });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/rendezvous', async (req, res) => {
  try {
    const { idPatient, nomPatient, medecin, date, heure, statut } = req.body;
    if (!idPatient || !nomPatient || !medecin || !date || !heure) {
      return res.status(400).json({ success: false, message: 'Champs requis: idPatient, nomPatient, medecin, date, heure' });
    }
    const rdv = await Rendezvous.create({ idPatient, nomPatient, medecin, date, heure, statut, createdBy: req.user.email });
    publish('CREE', rdv);
    res.status(201).json({ success: true, message: 'Rendez-vous créé', data: rdv });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.put('/api/rendezvous/:id', async (req, res) => {
  try {
    const rdv = await Rendezvous.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: new Date() },
      { new: true, runValidators: true }
    );
    if (!rdv) return res.status(404).json({ success: false, message: 'Rendez-vous non trouvé' });
    publish('MODIFIE', rdv);
    res.json({ success: true, message: 'Rendez-vous modifié', data: rdv });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.delete('/api/rendezvous/:id', async (req, res) => {
  try {
    const rdv = await Rendezvous.findByIdAndDelete(req.params.id);
    if (!rdv) return res.status(404).json({ success: false, message: 'Rendez-vous non trouvé' });
    publish('SUPPRIME', { id: req.params.id, nomPatient: rdv.nomPatient });
    res.json({ success: true, message: 'Rendez-vous supprimé' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

connectDB().then(async () => {
  await connectRabbitMQ();
  app.listen(PORT, () => console.log(`Rendezvous Service running on port ${PORT}`));
});
