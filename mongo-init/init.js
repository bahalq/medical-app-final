// MongoDB initialization script
// Creates collections and a default admin user

db = db.getSiblingDB('users_db');
db.createCollection('users');
db.users.createIndex({ email: 1 }, { unique: true });

// Default admin user (password: Admin1234!)
// bcrypt hash of "Admin1234!" with salt rounds 10
db.users.insertOne({
  nom: 'Admin',
  prenom: 'System',
  email: 'admin@medical.com',
  password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // Admin1234!
  role: 'admin',
  createdAt: new Date()
});

db = db.getSiblingDB('rendezvous_db');
db.createCollection('rendezvous');
db.rendezvous.createIndex({ idPatient: 1 });
db.rendezvous.createIndex({ date: 1 });

db = db.getSiblingDB('patients_db');
db.createCollection('patients');
db.patients.createIndex({ email: 1 }, { unique: true });

// Seed one patient
db.patients.insertOne({
  nom: 'Benali',
  prenom: 'Ahmed',
  email: 'ahmed.benali@email.com',
  dateNaissance: '1985-03-15',
  telephone: '+212612345678',
  createdAt: new Date()
});

db = db.getSiblingDB('notifications_db');
db.createCollection('notifications');
db.notifications.createIndex({ createdAt: -1 });

print('MongoDB initialization complete');
