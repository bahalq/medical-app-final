const express = require('express');
const mongoose = require('mongoose');
const amqp = require('amqplib');
const { verifyToken } = require('./middleware/auth');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3002;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/notifications_db';
const RABBITMQ_URI = process.env.RABBITMQ_URI || 'amqp://localhost:5672';
const QUEUE = 'rendezvous_queue';

const notifSchema = new mongoose.Schema({
  event: { type: String, required: true },
  data: { type: mongoose.Schema.Types.Mixed },
  processedAt: { type: Date, default: Date.now }
});

const Notification = mongoose.model('Notification', notifSchema);

const connectDB = async () => {
  for (let i = 0; i < 10; i++) {
    try {
      await mongoose.connect(MONGO_URI);
      console.log('Notifications Service: MongoDB connected');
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
      const ch = await conn.createChannel();
      await ch.assertQueue(QUEUE, { durable: true });
      ch.consume(QUEUE, async (msg) => {
        if (!msg) return;
        try {
          const payload = JSON.parse(msg.content.toString());
          console.log(`Notification received: ${payload.event}`, payload.data?.nomPatient || '');
          await Notification.create({ event: payload.event, data: payload.data });
          ch.ack(msg);
        } catch (err) {
          console.error('Error processing message:', err.message);
          ch.nack(msg, false, false);
        }
      });
      console.log('Notifications Service: RabbitMQ consumer started');
      return;
    } catch (err) {
      console.log(`RabbitMQ retry ${i + 1}/15...`);
      await new Promise(r => setTimeout(r, 4000));
    }
  }
  console.log('RabbitMQ unavailable - no consumer started');
};

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'notifications' }));

app.use(verifyToken);

app.get('/api/notifications', async (req, res) => {
  try {
    const notifs = await Notification.find().sort({ processedAt: -1 }).limit(50);
    res.json({ success: true, count: notifs.length, data: notifs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/api/notifications/event/:type', async (req, res) => {
  try {
    const notifs = await Notification.find({ event: req.params.type.toUpperCase() }).sort({ processedAt: -1 });
    res.json({ success: true, count: notifs.length, data: notifs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

connectDB().then(async () => {
  await connectRabbitMQ();
  app.listen(PORT, () => console.log(`Notifications Service running on port ${PORT}`));
});
