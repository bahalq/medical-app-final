'use client';
import { useEffect, useState } from 'react';
import { getPatients, createPatient, deletePatient, Patient } from '@/lib/api';
import { Users, Plus, Trash2, X, Loader2, Search, RefreshCw, User } from 'lucide-react';

const BLOOD = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function Modal({ title, onClose, onSubmit, loading }: {
  title: string; onClose: () => void; onSubmit: (d: Partial<Patient>) => void; loading: boolean;
}) {
  const [form, setForm] = useState<Partial<Patient>>({ nom: '', prenom: '', email: '', telephone: '', dateNaissance: '', groupeSanguin: '', adresse: '' });
  const set = (k: keyof Patient, v: string) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 50,
      background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
    }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: '16px', width: '100%', maxWidth: '480px' }} className="animate-in">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text)' }}>{title}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)', padding: '4px' }}><X size={16} /></button>
        </div>
        <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {(['nom', 'prenom'] as const).map(k => (
              <div key={k}>
                <label style={labelStyle}>{k === 'nom' ? 'Nom *' : 'Prénom *'}</label>
                <input value={form[k] || ''} onChange={e => set(k, e.target.value)} required style={inputStyle}
                  onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                  onBlur={e => e.target.style.borderColor = 'var(--border)'}
                />
              </div>
            ))}
          </div>
          <div>
            <label style={labelStyle}>Email *</label>
            <input type="email" value={form.email || ''} onChange={e => set('email', e.target.value)} required style={inputStyle}
              onFocus={e => e.target.style.borderColor = 'var(--accent)'}
              onBlur={e => e.target.style.borderColor = 'var(--border)'}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={labelStyle}>Téléphone</label>
              <input value={form.telephone || ''} onChange={e => set('telephone', e.target.value)} style={inputStyle}
                onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                onBlur={e => e.target.style.borderColor = 'var(--border)'}
              />
            </div>
            <div>
              <label style={labelStyle}>Date de naissance</label>
              <input type="date" value={form.dateNaissance || ''} onChange={e => set('dateNaissance', e.target.value)} style={inputStyle}
                onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                onBlur={e => e.target.style.borderColor = 'var(--border)'}
              />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={labelStyle}>Groupe sanguin</label>
              <select value={form.groupeSanguin || ''} onChange={e => set('groupeSanguin', e.target.value)} style={{ ...inputStyle, appearance: 'none' }}>
                {BLOOD.map(b => <option key={b} value={b}>{b || '—'}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Adresse</label>
              <input value={form.adresse || ''} onChange={e => set('adresse', e.target.value)} style={inputStyle}
                onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                onBlur={e => e.target.style.borderColor = 'var(--border)'}
              />
            </div>
          </div>
          <button onClick={() => onSubmit(form)} disabled={loading || !form.nom || !form.prenom || !form.email}
            style={{ ...btnPrimary, opacity: (!form.nom || !form.prenom || !form.email) ? 0.5 : 1 }}>
            {loading ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : null}
            Créer le patient
          </button>
        </div>
      </div>
    </div>
  );
}

const labelStyle: React.CSSProperties = { display: 'block', fontSize: '11px', color: 'var(--text2)', marginBottom: '5px', fontWeight: 500 };
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 10px',
  background: 'var(--bg3)', border: '1px solid var(--border)',
  borderRadius: '7px', color: 'var(--text)', fontSize: '13px',
  outline: 'none', fontFamily: 'inherit', transition: 'border-color .15s',
};
const btnPrimary: React.CSSProperties = {
  padding: '9px 16px', background: 'var(--accent)', border: 'none',
  borderRadius: '8px', color: 'white', fontSize: '13px', fontWeight: 500,
  cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
  fontFamily: 'inherit',
};

export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [filtered, setFiltered] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await getPatients();
      setPatients(res.data);
      setFiltered(res.data);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Erreur'); }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);
  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(patients.filter(p =>
      [p.nom, p.prenom, p.email, p.telephone].some(v => v?.toLowerCase().includes(q))
    ));
  }, [search, patients]);

  const handleCreate = async (data: Partial<Patient>) => {
    setSaving(true);
    try { await createPatient(data); setShowModal(false); await load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Erreur'); }
    setSaving(false);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Supprimer ${name} ?`)) return;
    try { await deletePatient(id); setPatients(p => p.filter(x => x._id !== id)); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Erreur'); }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Users size={20} color="var(--accent)" />
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text)' }}>Patients</h1>
            <p style={{ fontSize: '12px', color: 'var(--text2)' }}>{patients.length} patient(s) au total</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={load} style={{ ...btnPrimary, background: 'transparent', border: '1px solid var(--border)', color: 'var(--text2)' }}>
            <RefreshCw size={14} />
          </button>
          <button onClick={() => setShowModal(true)} style={btnPrimary}>
            <Plus size={14} /> Nouveau patient
          </button>
        </div>
      </div>

      {error && <div style={{ padding: '10px 14px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px', color: 'var(--red)', fontSize: '13px', marginBottom: '1rem' }}>{error}</div>}

      {/* Search */}
      <div style={{ position: 'relative', marginBottom: '1rem' }}>
        <Search size={14} color="var(--text3)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un patient…"
          style={{ ...inputStyle, paddingLeft: '34px', marginBottom: 0 }}
          onFocus={e => e.target.style.borderColor = 'var(--accent)'}
          onBlur={e => e.target.style.borderColor = 'var(--border)'}
        />
      </div>

      {/* Table */}
      <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Patient', 'Email', 'Téléphone', 'Groupe', 'Inscrit le', ''].map(h => (
                <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: '11px', fontWeight: 500, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '.04em' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ padding: '3rem', textAlign: 'center', color: 'var(--text2)' }}>Chargement…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: '3rem', textAlign: 'center', color: 'var(--text3)' }}>Aucun patient trouvé</td></tr>
            ) : filtered.map((p, i) => (
              <tr key={p._id} style={{ borderBottom: i < filtered.length - 1 ? '1px solid var(--border)' : 'none', transition: 'background .1s' }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.02)'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
              >
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '30px', height: '30px', borderRadius: '50%', background: 'var(--bg3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <User size={14} color="var(--text2)" />
                    </div>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text)' }}>{p.prenom} {p.nom}</div>
                      {p.dateNaissance && <div style={{ fontSize: '11px', color: 'var(--text3)' }}>né(e) le {p.dateNaissance}</div>}
                    </div>
                  </div>
                </td>
                <td style={{ padding: '12px 16px', fontSize: '13px', color: 'var(--text2)' }}>{p.email}</td>
                <td style={{ padding: '12px 16px', fontSize: '13px', color: 'var(--text2)' }}>{p.telephone || '—'}</td>
                <td style={{ padding: '12px 16px' }}>
                  {p.groupeSanguin ? (
                    <span style={{ fontSize: '12px', fontWeight: 600, padding: '2px 8px', borderRadius: '999px', background: 'rgba(239,68,68,0.1)', color: 'var(--red)', fontFamily: 'DM Mono, monospace' }}>
                      {p.groupeSanguin}
                    </span>
                  ) : <span style={{ color: 'var(--text3)', fontSize: '13px' }}>—</span>}
                </td>
                <td style={{ padding: '12px 16px', fontSize: '12px', color: 'var(--text3)', fontFamily: 'DM Mono, monospace' }}>
                  {new Date(p.createdAt).toLocaleDateString('fr-FR')}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <button onClick={() => handleDelete(p._id, `${p.prenom} ${p.nom}`)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)', padding: '4px', borderRadius: '6px', transition: 'all .15s' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--red)'; (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.1)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text3)'; (e.currentTarget as HTMLElement).style.background = 'none'; }}
                  ><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && <Modal title="Nouveau patient" onClose={() => setShowModal(false)} onSubmit={handleCreate} loading={saving} />}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
