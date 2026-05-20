'use client';
import { useEffect, useState } from 'react';
import { getNotifications, Notification } from '@/lib/api';
import { Bell, CheckCircle, AlertCircle, XCircle, RefreshCw } from 'lucide-react';

const EVENT_CONFIG: Record<string, { icon: React.ReactNode; label: string; bg: string; color: string }> = {
  CREE: { icon: <CheckCircle size={14} />, label: 'Créé', bg: 'rgba(34,197,94,0.1)', color: 'var(--green)' },
  MODIFIE: { icon: <AlertCircle size={14} />, label: 'Modifié', bg: 'rgba(245,158,11,0.1)', color: 'var(--amber)' },
  SUPPRIME: { icon: <XCircle size={14} />, label: 'Supprimé', bg: 'rgba(239,68,68,0.1)', color: 'var(--red)' },
};

export default function NotificationsPage() {
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('TOUS');
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try { const res = await getNotifications(); setNotifs(res.data); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Erreur'); }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = filter === 'TOUS' ? notifs : notifs.filter(n => n.event === filter);
  const counts = { TOUS: notifs.length, CREE: notifs.filter(n => n.event === 'CREE').length, MODIFIE: notifs.filter(n => n.event === 'MODIFIE').length, SUPPRIME: notifs.filter(n => n.event === 'SUPPRIME').length };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Bell size={20} color="var(--amber)" />
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text)' }}>Notifications</h1>
            <p style={{ fontSize: '12px', color: 'var(--text2)' }}>Événements RabbitMQ en temps réel</p>
          </div>
        </div>
        <button onClick={load} style={{
          padding: '8px 14px', background: 'transparent', border: '1px solid var(--border)',
          borderRadius: '8px', color: 'var(--text2)', fontSize: '13px', cursor: 'pointer',
          display: 'flex', alignItems: 'center', gap: '6px', fontFamily: 'inherit',
        }}>
          <RefreshCw size={14} style={loading ? { animation: 'spin 1s linear infinite' } : {}} />
          Actualiser
        </button>
      </div>

      {error && <div style={{ padding: '10px 14px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px', color: 'var(--red)', fontSize: '13px', marginBottom: '1rem' }}>{error}</div>}

      {/* Filter pills */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '1.25rem' }}>
        {['TOUS', 'CREE', 'MODIFIE', 'SUPPRIME'].map(f => {
          const conf = EVENT_CONFIG[f];
          const active = filter === f;
          return (
            <button key={f} onClick={() => setFilter(f)} style={{
              padding: '6px 14px', borderRadius: '999px', fontSize: '12px', fontWeight: 500,
              cursor: 'pointer', fontFamily: 'inherit', transition: 'all .15s',
              border: active ? 'none' : '1px solid var(--border)',
              background: active ? (conf?.bg || 'rgba(255,255,255,0.08)') : 'transparent',
              color: active ? (conf?.color || 'var(--text)') : 'var(--text2)',
            }}>
              {f === 'TOUS' ? 'Tous' : f.charAt(0) + f.slice(1).toLowerCase()} ({counts[f as keyof typeof counts]})
            </button>
          );
        })}
      </div>

      {/* Notifications list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text2)' }}>Chargement…</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text3)', background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: '12px' }}>
            Aucune notification
          </div>
        ) : filtered.map((n, i) => {
          const conf = EVENT_CONFIG[n.event] || { icon: <Bell size={14} />, label: n.event, bg: 'rgba(255,255,255,0.05)', color: 'var(--text2)' };
          const data = n.data as Record<string, unknown>;
          return (
            <div key={n._id} className="animate-in" style={{ animationDelay: `${i * 30}ms`, background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: '10px', padding: '12px 16px', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <div style={{ width: '30px', height: '30px', borderRadius: '8px', flexShrink: 0, background: conf.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: conf.color, marginTop: '1px' }}>
                {conf.icon}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text)' }}>
                    Rendez-vous {conf.label.toLowerCase()}
                  </span>
                  <span style={{ fontSize: '11px', padding: '1px 8px', borderRadius: '999px', background: conf.bg, color: conf.color, fontWeight: 500 }}>
                    {n.event}
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text2)', lineHeight: 1.6 }}>
                  {data.nomPatient ? <span>Patient: <strong style={{ color: 'var(--text)' }}>{String(data.nomPatient)}</strong></span> : null}
                  {data.medecin ? <span> · Médecin: <strong style={{ color: 'var(--text)' }}>{String(data.medecin)}</strong></span> : null}
                  {data.date && data.heure ? <span> · {String(data.date)} à {String(data.heure)}</span> : null}
                </div>
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text3)', fontFamily: 'DM Mono, monospace', flexShrink: 0 }}>
                {new Date(n.processedAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          );
        })}
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
