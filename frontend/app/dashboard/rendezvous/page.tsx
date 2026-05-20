'use client';

import { useEffect, useState } from 'react';
import { getRendezvous, createRendezvous, updateRendezvous, deleteRendezvous, Rendezvous } from '@/lib/api';
import { CalendarDays, Plus, Trash2, X, Loader2, RefreshCw, Edit2, Check, Clock3 } from 'lucide-react';

const STATUTS = ['planifié', 'confirmé', 'annulé', 'terminé'];

const STATUS_LABELS: Record<string, string> = {
  planifié: 'planifié',
  confirmé: 'confirmé',
  annulé: 'annulé',
  terminé: 'terminé',
};

const STATUT_STYLE: Record<string, { bg: string; color: string }> = {
  planifié: { bg: 'rgba(79,142,247,0.12)', color: 'var(--accent)' },
  confirmé: { bg: 'rgba(34,197,94,0.12)', color: 'var(--green)' },
  annulé: { bg: 'rgba(239,68,68,0.12)', color: 'var(--red)' },
  terminé: { bg: 'rgba(85,93,117,0.22)', color: 'var(--text3)' },
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '13px',
  color: '#8f96ad',
  marginBottom: '10px',
  fontWeight: 500,
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '17px 18px',
  background: '#1b2030',
  border: '1px solid #2b3246',
  borderRadius: '12px',
  color: '#eef2ff',
  fontSize: '15px',
  outline: 'none',
  fontFamily: 'inherit',
  transition: 'border-color .15s',
};

const btnPrimary: React.CSSProperties = {
  padding: '9px 16px',
  background: 'var(--accent)',
  border: 'none',
  borderRadius: '8px',
  color: 'white',
  fontSize: '13px',
  fontWeight: 500,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  fontFamily: 'inherit',
};

const inputWrapStyle: React.CSSProperties = { position: 'relative' };
const panelStyle: React.CSSProperties = {
  background: 'linear-gradient(180deg, rgba(18,22,32,0.98) 0%, rgba(14,18,28,0.98) 100%)',
  border: '1px solid #252c3d',
  borderRadius: '22px',
  boxShadow: '0 24px 60px rgba(0,0,0,0.22)',
};

function normalizeStatus(statut: string) {
  const map: Record<string, string> = {
    planifie: 'planifie',
    'planifiÃ©': 'planifie',
    'planifiÃƒÂ©': 'planifie',
    confirme: 'confirme',
    'confirmÃ©': 'confirme',
    'confirmÃƒÂ©': 'confirme',
    annule: 'annule',
    'annulÃ©': 'annule',
    'annulÃƒÂ©': 'annule',
    termine: 'termine',
    'terminÃ©': 'termine',
    'terminÃƒÂ©': 'termine',
  };

  return map[statut] || statut;
}

function CreateModal({
  onClose,
  onSubmit,
  loading,
}: {
  onClose: () => void;
  onSubmit: (d: Partial<Rendezvous>) => void;
  loading: boolean;
}) {
  const today = new Date().toISOString().split('T')[0];
  const [form, setForm] = useState<Partial<Rendezvous>>({
    idPatient: 1,
    nomPatient: '',
    medecin: '',
    date: today,
    heure: '09:00',
    statut: 'planifié',
  });

  const set = (k: keyof Rendezvous, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const handlePatientIdChange = (value: string) => {
    const idPatient = parseInt(value, 10) || 1;
    set('idPatient', idPatient);
  };

  const valid = Boolean(form.nomPatient && form.medecin && form.date && form.heure);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        background: 'rgba(0,0,0,0.72)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          background: '#121620',
          border: '1px solid #2a3040',
          borderRadius: '22px',
          width: '100%',
          maxWidth: '690px',
          boxShadow: '0 30px 90px rgba(0,0,0,0.45)',
          overflow: 'hidden',
        }}
        className="animate-in"
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '30px 34px',
            borderBottom: '1px solid #252b39',
          }}
        >
          <h2 style={{ fontSize: '23px', fontWeight: 700, color: '#f5f7ff' }}>Nouveau rendez-vous</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9099b2', padding: '4px' }}>
            <X size={24} />
          </button>
        </div>

        <div style={{ padding: '34px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
          <div className="rdv-form-grid rdv-form-grid-top" style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '18px' }}>
            <div>
              <label style={labelStyle}>ID patient</label>
              <input
                type="number"
                value={form.idPatient || 1}
                onChange={e => handlePatientIdChange(e.target.value)}
                style={inputStyle}
                onFocus={e => {
                  e.target.style.borderColor = 'var(--accent)';
                }}
                onBlur={e => {
                  e.target.style.borderColor = '#2b3246';
                }}
              />
            </div>

            <div>
              <label style={labelStyle}>Nom du patient *</label>
              <input
                value={form.nomPatient || ''}
                onChange={e => set('nomPatient', e.target.value)}
                style={inputStyle}
                onFocus={e => {
                  e.target.style.borderColor = 'var(--accent)';
                }}
                onBlur={e => {
                  e.target.style.borderColor = '#2b3246';
                }}
              />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Medecin *</label>
            <input
              value={form.medecin || ''}
              onChange={e => set('medecin', e.target.value)}
              placeholder="Dr. Nom"
              style={inputStyle}
              onFocus={e => {
                e.target.style.borderColor = 'var(--accent)';
              }}
              onBlur={e => {
                e.target.style.borderColor = '#2b3246';
              }}
            />
          </div>

          <div className="rdv-form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
            <div>
              <label style={labelStyle}>Date *</label>
              <div style={inputWrapStyle}>
                <input
                  type="date"
                  value={form.date || ''}
                  onChange={e => set('date', e.target.value)}
                  style={{ ...inputStyle, paddingRight: '52px' }}
                  onFocus={e => {
                    e.target.style.borderColor = 'var(--accent)';
                  }}
                  onBlur={e => {
                    e.target.style.borderColor = '#2b3246';
                  }}
                />
                <CalendarDays size={18} style={{ position: 'absolute', right: '18px', top: '50%', transform: 'translateY(-50%)', color: '#8b93aa', pointerEvents: 'none' }} />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Heure *</label>
              <div style={inputWrapStyle}>
                <input
                  type="time"
                  value={form.heure || ''}
                  onChange={e => set('heure', e.target.value)}
                  style={{ ...inputStyle, paddingRight: '52px' }}
                  onFocus={e => {
                    e.target.style.borderColor = 'var(--accent)';
                  }}
                  onBlur={e => {
                    e.target.style.borderColor = '#2b3246';
                  }}
                />
                <Clock3 size={18} style={{ position: 'absolute', right: '18px', top: '50%', transform: 'translateY(-50%)', color: '#8b93aa', pointerEvents: 'none' }} />
              </div>
            </div>
          </div>

          <div>
            <label style={labelStyle}>Statut</label>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {STATUTS.map(s => (
                <button
                  key={s}
                  onClick={() => set('statut', s)}
                  style={{
                    padding: '12px 18px',
                    borderRadius: '999px',
                    fontSize: '15px',
                    border: `1px solid ${normalizeStatus(form.statut || '') === s ? 'transparent' : '#2b3246'}`,
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    background: normalizeStatus(form.statut || '') === s ? (STATUT_STYLE[s]?.bg || '#1b2030') : 'transparent',
                    color: normalizeStatus(form.statut || '') === s ? (STATUT_STYLE[s]?.color || '#eef2ff') : '#949bb0',
                  }}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => onSubmit(form)}
            disabled={loading || !valid}
            style={{
              ...btnPrimary,
              opacity: !valid ? 0.55 : 1,
              marginTop: '4px',
              width: '100%',
              justifyContent: 'center',
              padding: '18px 22px',
              borderRadius: '14px',
              fontSize: '18px',
              fontWeight: 600,
              background: '#4d87ea',
            }}
          >
            {loading ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Check size={14} />}
            Creer le rendez-vous
          </button>
        </div>
      </div>
    </div>
  );
}

export default function RendezvousPage() {
  const [rdvs, setRdvs] = useState<Rendezvous[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingStatus, setEditingStatus] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await getRendezvous();
      setRdvs(res.data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erreur');
    }
    setLoading(false);
  };

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void load();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  const handleCreate = async (data: Partial<Rendezvous>) => {
    setSaving(true);
    try {
      await createRendezvous(data);
      setShowModal(false);
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erreur');
    }
    setSaving(false);
  };

  const handleStatusChange = async (id: string, statut: string) => {
    try {
      await updateRendezvous(id, { statut });
      setRdvs(r => r.map(x => (x._id === id ? { ...x, statut } : x)));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erreur');
    }
    setEditingStatus(null);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer ce rendez-vous ?')) return;
    try {
      await deleteRendezvous(id);
      setRdvs(r => r.filter(x => x._id !== id));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erreur');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="rdv-topbar" style={{ ...panelStyle, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', padding: '22px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '46px', height: '46px', borderRadius: '14px', display: 'grid', placeItems: 'center', background: 'rgba(77,135,234,0.14)', border: '1px solid rgba(77,135,234,0.24)' }}>
            <CalendarDays size={22} color="#77a7ff" />
          </div>
          <div>
            <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#f5f7ff' }}>Rendez-vous</h1>
            <p style={{ fontSize: '13px', color: '#9098ad', marginTop: '4px' }}>{rdvs.length} rendez-vous au total</p>
          </div>
        </div>
        <div className="rdv-topbar-actions" style={{ display: 'flex', gap: '10px' }}>
          <button onClick={load} style={{ ...btnPrimary, background: '#171d29', border: '1px solid #2b3246', color: '#d8def0', borderRadius: '12px', padding: '12px 14px' }}>
            <RefreshCw size={14} />
          </button>
          <button onClick={() => setShowModal(true)} style={{ ...btnPrimary, background: '#4d87ea', borderRadius: '12px', padding: '12px 18px', fontSize: '14px', fontWeight: 600 }}>
            <Plus size={16} />
            Nouveau RDV
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '14px', color: 'var(--red)', fontSize: '13px' }}>
          {error}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {loading ? (
          <div style={{ ...panelStyle, padding: '3.5rem', textAlign: 'center', color: 'var(--text2)' }}>Chargement...</div>
        ) : rdvs.length === 0 ? (
          <div style={{ ...panelStyle, padding: '3.5rem', textAlign: 'center', color: 'var(--text3)' }}>
            Aucun rendez-vous
          </div>
        ) : (
          rdvs.map(rdv => (
            <div key={rdv._id} className="rdv-row" style={{ ...panelStyle, padding: '18px 20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ textAlign: 'center', minWidth: '66px', padding: '10px 8px', background: '#171d29', borderRadius: '16px', border: '1px solid #2b3246' }}>
                <div style={{ fontSize: '22px', fontWeight: 700, color: '#f4f7ff', lineHeight: 1 }}>
                  {new Date(rdv.date).getDate().toString().padStart(2, '0')}
                </div>
                <div style={{ fontSize: '11px', color: '#8d95aa', textTransform: 'uppercase', marginTop: '4px', letterSpacing: '0.08em' }}>
                  {new Date(rdv.date).toLocaleDateString('fr-FR', { month: 'short' })}
                </div>
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '16px', fontWeight: 600, color: '#f2f5ff' }}>
                  {rdv.nomPatient}
              </div>
                <div style={{ fontSize: '13px', color: '#9098ad', marginTop: '4px' }}>
                  {rdv.medecin} · {rdv.heure}
                </div>
              </div>

              {editingStatus === rdv._id ? (
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {STATUTS.map(s => (
                    <button
                      key={s}
                      onClick={() => handleStatusChange(rdv._id, s)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: '999px',
                        fontSize: '12px',
                        border: '1px solid #2b3246',
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                        background: STATUT_STYLE[s]?.bg || 'var(--bg3)',
                        color: STATUT_STYLE[s]?.color || 'var(--text)',
                      }}
                    >
                      {STATUS_LABELS[s]}
                    </button>
                  ))}
                  <button onClick={() => setEditingStatus(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)', padding: '8px' }}>
                    <X size={12} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setEditingStatus(rdv._id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '9px 14px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: 600,
                    border: 'none',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    ...STATUT_STYLE[normalizeStatus(rdv.statut)],
                  }}
                >
                  {STATUS_LABELS[normalizeStatus(rdv.statut)] || rdv.statut}
                  <Edit2 size={10} />
                </button>
              )}

              <button
                onClick={() => handleDelete(rdv._id)}
                style={{ background: '#171d29', border: '1px solid #2b3246', cursor: 'pointer', color: 'var(--text3)', padding: '10px', borderRadius: '12px', transition: 'all .15s' }}
                onMouseEnter={e => {
                  e.currentTarget.style.color = 'var(--red)';
                  e.currentTarget.style.background = 'rgba(239,68,68,0.1)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.color = 'var(--text3)';
                  e.currentTarget.style.background = 'none';
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))
        )}
      </div>

      {showModal && <CreateModal onClose={() => setShowModal(false)} onSubmit={handleCreate} loading={saving} />}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 720px) {
          .rdv-form-grid,
          .rdv-form-grid-top,
          .rdv-topbar,
          .rdv-row {
            grid-template-columns: 1fr !important;
          }
        }
        @media (max-width: 720px) {
          .rdv-topbar,
          .rdv-row {
            flex-direction: column;
            align-items: stretch !important;
          }
          .rdv-topbar-actions {
            width: 100%;
          }
          .rdv-topbar-actions > button {
            flex: 1;
            justify-content: center;
          }
        }
      `}</style>
    </div>
  );
}
