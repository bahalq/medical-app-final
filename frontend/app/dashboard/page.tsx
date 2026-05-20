'use client';
import { useEffect, useState } from 'react';
import { getPatients, getRendezvous, getNotifications } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Users, CalendarDays, Bell, TrendingUp, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

interface Stats {
  patients: number;
  rdv: number;
  notifications: number;
  rdvByStatus: Record<string, number>;
  recentNotifs: { event: string; time: string }[];
}

const STATUS_COLORS: Record<string, string> = {
  planifié: 'var(--accent)',
  confirmé: 'var(--green)',
  annulé: 'var(--red)',
  terminé: 'var(--text3)',
};

const EVENT_ICONS: Record<string, React.ReactNode> = {
  CREE: <CheckCircle size={14} color="var(--green)" />,
  MODIFIE: <AlertCircle size={14} color="var(--amber)" />,
  SUPPRIME: <XCircle size={14} color="var(--red)" />,
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [p, r, n] = await Promise.all([
          getPatients(), getRendezvous(), getNotifications(),
        ]);
        const rdvByStatus: Record<string, number> = {};
        r.data.forEach(rdv => { rdvByStatus[rdv.statut] = (rdvByStatus[rdv.statut] || 0) + 1; });
        setStats({
          patients: p.count,
          rdv: r.count,
          notifications: n.count,
          rdvByStatus,
          recentNotifs: n.data.slice(0, 5).map(notif => ({
            event: notif.event,
            time: new Date(notif.processedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
          })),
        });
      } catch { /* ignore */ }
      setLoading(false);
    })();
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir';

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '22px', fontWeight: 600, color: 'var(--text)', marginBottom: '4px' }}>
          {greeting}, {user?.prenom} 👋
        </h1>
        <p style={{ color: 'var(--text2)', fontSize: '13px' }}>
          {new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        {[
          { label: 'Patients', value: stats?.patients ?? '—', icon: Users, color: 'var(--accent)', bg: 'rgba(79,142,247,0.1)' },
          { label: 'Rendez-vous', value: stats?.rdv ?? '—', icon: CalendarDays, color: 'var(--teal)', bg: 'rgba(20,184,166,0.1)' },
          { label: 'Notifications', value: stats?.notifications ?? '—', icon: Bell, color: 'var(--amber)', bg: 'rgba(245,158,11,0.1)' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} style={{
            background: 'var(--bg2)', border: '1px solid var(--border)',
            borderRadius: '12px', padding: '1.25rem',
            display: 'flex', alignItems: 'center', gap: '1rem',
          }}>
            <div style={{
              width: '42px', height: '42px', borderRadius: '10px',
              background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <Icon size={20} color={color} />
            </div>
            <div>
              <div style={{ fontSize: '22px', fontWeight: 600, color: 'var(--text)', lineHeight: 1 }}>
                {loading ? '...' : value}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text2)', marginTop: '4px' }}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        {/* RDV by status */}
        <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: '12px', padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1rem' }}>
            <TrendingUp size={16} color="var(--text2)" />
            <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text)' }}>Rendez-vous par statut</span>
          </div>
          {stats && Object.entries(stats.rdvByStatus).length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {Object.entries(stats.rdvByStatus).map(([status, count]) => {
                const pct = Math.round((count / stats.rdv) * 100);
                return (
                  <div key={status}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text2)', textTransform: 'capitalize' }}>{status}</span>
                      <span style={{ fontSize: '12px', color: 'var(--text)', fontWeight: 500 }}>{count}</span>
                    </div>
                    <div style={{ height: '4px', background: 'var(--bg3)', borderRadius: '2px' }}>
                      <div style={{
                        height: '100%', borderRadius: '2px',
                        width: `${pct}%`,
                        background: STATUS_COLORS[status] || 'var(--text3)',
                        transition: 'width .5s ease',
                      }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={{ fontSize: '13px', color: 'var(--text3)' }}>Aucun rendez-vous</p>
          )}
        </div>

        {/* Recent notifications */}
        <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: '12px', padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1rem' }}>
            <Clock size={16} color="var(--text2)" />
            <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text)' }}>Activité récente</span>
          </div>
          {stats && stats.recentNotifs.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {stats.recentNotifs.map((n, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px', background: 'var(--bg3)', borderRadius: '8px' }}>
                  {EVENT_ICONS[n.event] || <Bell size={14} color="var(--text2)" />}
                  <span style={{ flex: 1, fontSize: '12px', color: 'var(--text)', fontWeight: 500 }}>RDV {n.event}</span>
                  <span style={{ fontSize: '11px', color: 'var(--text3)', fontFamily: 'DM Mono, monospace' }}>{n.time}</span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: '13px', color: 'var(--text3)' }}>Aucune notification</p>
          )}
        </div>
      </div>
    </div>
  );
}
