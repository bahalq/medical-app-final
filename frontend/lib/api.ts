const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost';

function getToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
}

async function req<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opts.headers,
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
  return data;
}

export interface LoginResponse {
  success: boolean;
  data: { token: string; user: User };
}
export interface User {
  id: string; nom: string; prenom: string; email: string; role: string;
}
export const login = (email: string, password: string) =>
  req<LoginResponse>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });

export const register = (body: { nom: string; prenom: string; email: string; password: string; role?: string }) =>
  req<{ success: boolean; data: User }>('/auth/register', { method: 'POST', body: JSON.stringify(body) });

export interface Patient {
  _id: string; nom: string; prenom: string; email: string;
  dateNaissance?: string; telephone?: string; adresse?: string;
  groupeSanguin?: string; antecedents?: string[];
  createdAt: string; updatedAt: string;
}
export const getPatients = () => req<{ success: boolean; count: number; data: Patient[] }>('/api/patients');
export const getPatient = (id: string) => req<{ success: boolean; data: Patient }>(`/api/patients/${id}`);
export const createPatient = (body: Partial<Patient>) =>
  req<{ success: boolean; data: Patient }>('/api/patients', { method: 'POST', body: JSON.stringify(body) });
export const updatePatient = (id: string, body: Partial<Patient>) =>
  req<{ success: boolean; data: Patient }>(`/api/patients/${id}`, { method: 'PUT', body: JSON.stringify(body) });
export const deletePatient = (id: string) =>
  req<{ success: boolean; message: string }>(`/api/patients/${id}`, { method: 'DELETE' });

export interface Rendezvous {
  _id: string; idPatient: number; nomPatient: string; medecin: string;
  date: string; heure: string; statut: string; createdBy?: string;
  createdAt: string; updatedAt: string;
}
export const getRendezvous = () => req<{ success: boolean; count: number; data: Rendezvous[] }>('/api/rendezvous');
export const createRendezvous = (body: Partial<Rendezvous>) =>
  req<{ success: boolean; data: Rendezvous }>('/api/rendezvous', { method: 'POST', body: JSON.stringify(body) });
export const updateRendezvous = (id: string, body: Partial<Rendezvous>) =>
  req<{ success: boolean; data: Rendezvous }>(`/api/rendezvous/${id}`, { method: 'PUT', body: JSON.stringify(body) });
export const deleteRendezvous = (id: string) =>
  req<{ success: boolean; message: string }>(`/api/rendezvous/${id}`, { method: 'DELETE' });

export interface Notification {
  _id: string; event: string; data: Record<string, unknown>; processedAt: string;
}
export const getNotifications = () =>
  req<{ success: boolean; count: number; data: Notification[] }>('/api/notifications');
