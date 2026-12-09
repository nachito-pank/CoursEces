import { useState, useEffect, useCallback, FormEvent } from 'react';
import {
  Shield, Plus, Edit2, Trash2, X, Key, Users, Layers, LogOut, Search,
  Mail, Phone, CheckCircle2, AlertCircle,
} from 'lucide-react';
import { supabase, Teacher, Field } from '../lib/supabase';
import { Link } from '../components/Link';
import { getErrorMessage } from '../lib/utils';

/** Sha256 de la clé documentée, utilisé uniquement si la fonction SQL n'est pas encore appliquée. */
const ADMIN_KEY_HASH = '0e89f223e226ae63268cf39152ab75722e811b89d29efb22a852f1667bd22ae0';

type AdminFormData = {
  name: string;
  email: string;
  phone: string;
  password: string;
};

type EditableItem = Teacher | Field;

const emptyForm: AdminFormData = { name: '', email: '', phone: '', password: '' };

export function Admin() {
  const [authenticated, setAuthenticated] = useState(false);
  const [adminKey, setAdminKey] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [activeTab, setActiveTab] = useState<'teachers' | 'fields'>('teachers');
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [fields, setFields] = useState<Field[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<'teacher' | 'field'>('teacher');
  const [editingItem, setEditingItem] = useState<EditableItem | null>(null);
  const [formData, setFormData] = useState<AdminFormData>(emptyForm);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [searchTerm, setSearchTerm] = useState('');

  const showMessage = useCallback((type: string, text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  }, []);

  const hashPassword = useCallback(async (password: string): Promise<string> => {
    const data = new TextEncoder().encode(password);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hash))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: teachersData } = await supabase
        .from('teachers')
        .select('id, name, email, phone, created_at')
        .order('name');

      const { data: fieldsData } = await supabase
        .from('fields')
        .select('*')
        .order('name');

      if (teachersData) setTeachers(teachersData);
      if (fieldsData) setFields(fieldsData);
    } catch {
      showMessage('error', 'Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  }, [showMessage]);

  useEffect(() => {
    if (sessionStorage.getItem('adminAuth') === 'true') {
      setAuthenticated(true);
      loadData();
    }
  }, [loadData]);

  const handleAdminLogin = async (e: FormEvent) => {
    e.preventDefault();
    setVerifying(true);
    setMessage({ type: '', text: '' });

    try {
      // La clé est vérifiée côté base quand la migration SQL est appliquée.
      const { data, error } = await supabase.rpc('verify_admin_key', { p_key: adminKey });

      let isAuthorized = false;
      if (!error) {
        isAuthorized = data === true;
      } else if (error.code === 'PGRST202' || error.code === '42883' || /does not exist|not found/i.test(error.message)) {
        console.warn('[admin] verify_admin_key indisponible, utilisation du mode legacy.', error.message);
        isAuthorized = (await hashPassword(adminKey)) === ADMIN_KEY_HASH;
      } else {
        showMessage('error', 'Vérification administration indisponible');
        return;
      }

      if (!isAuthorized) {
        showMessage('error', 'Clé admin incorrecte');
        return;
      }

      setAuthenticated(true);
      sessionStorage.setItem('adminAuth', 'true');
      setAdminKey('');
      await loadData();
    } catch {
      showMessage('error', 'Erreur de vérification de la clé');
    } finally {
      setVerifying(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('adminAuth');
    setAuthenticated(false);
    setMessage({ type: '', text: '' });
    setAdminKey('');
    setSearchTerm('');
  };

  const handleOpenModal = (type: 'teacher' | 'field', item?: EditableItem) => {
    setModalType(type);
    setEditingItem(item ?? null);

    if (type === 'teacher' && item) {
      const teacher = item as Teacher;
      setFormData({
        name: teacher.name,
        email: teacher.email,
        phone: teacher.phone ?? '',
        password: '',
      });
    } else if (item) {
      const field = item as Field;
      setFormData({ name: field.name, email: '', phone: '', password: '' });
    } else {
      setFormData(emptyForm);
    }

    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingItem(null);
    setFormData(emptyForm);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    try {
      if (modalType === 'teacher') {
        const teacherData: Partial<Teacher> & { password_hash?: string } = {
          name: formData.name,
          email: formData.email,
          phone: formData.phone || null,
        };

        if (formData.password) {
          teacherData.password_hash = await hashPassword(formData.password);
        }

        if (editingItem) {
          const { error } = await supabase
            .from('teachers')
            .update(teacherData)
            .eq('id', editingItem.id);

          if (error) throw error;
          showMessage('success', 'Enseignant modifié avec succès');
        } else {
          if (!formData.password) {
            showMessage('error', 'Le mot de passe est requis');
            return;
          }

          const { error } = await supabase
            .from('teachers')
            .insert([teacherData]);

          if (error) throw error;
          showMessage('success', 'Enseignant ajouté avec succès');
        }
      } else {
        const fieldData = { name: formData.name };

        if (editingItem) {
          const { error } = await supabase
            .from('fields')
            .update(fieldData)
            .eq('id', editingItem.id);

          if (error) throw error;
          showMessage('success', 'Filière modifiée avec succès');
        } else {
          const { error } = await supabase
            .from('fields')
            .insert([fieldData]);

          if (error) throw error;
          showMessage('success', 'Filière ajoutée avec succès');
        }
      }

      handleCloseModal();
      loadData();
    } catch (error) {
      showMessage('error', getErrorMessage(error, "Erreur lors de l'enregistrement"));
    }
  };

  const handleDelete = async (type: 'teacher' | 'field', id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet élément ?')) return;

    try {
      const table = type === 'teacher' ? 'teachers' : 'fields';
      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', id);

      if (error) throw error;
      showMessage('success', `${type === 'teacher' ? 'Enseignant' : 'Filière'} supprimé(e) avec succès`);
      loadData();
    } catch (error) {
      showMessage('error', getErrorMessage(error, 'Erreur lors de la suppression'));
    }
  };

  const query = searchTerm.trim().toLowerCase();
  const visibleTeachers = teachers.filter((teacher) =>
    !query ||
    teacher.name.toLowerCase().includes(query) ||
    teacher.email.toLowerCase().includes(query) ||
    (teacher.phone ?? '').includes(query)
  );
  const visibleFields = fields.filter((field) => field.name.toLowerCase().includes(query));

  const stats = [
    { label: 'Enseignants', value: teachers.length, icon: Users, hint: 'Comptes actifs' },
    { label: 'Filières', value: fields.length, icon: Layers, hint: 'Domaines configurés' },
    { label: 'Session', value: 'Active', icon: Shield, hint: 'Accès administrateur' },
  ];

  if (!authenticated) {
    return (
      <div className="auth-backdrop relative min-h-screen flex items-center justify-center px-4 py-12 overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="orb absolute -top-40 -left-32 w-[28rem] h-[28rem] bg-indigo-600/15" />
          <div className="grid-pattern absolute inset-0 opacity-50" />
        </div>

        <div className="relative w-full max-w-md">
          <div className="text-center mb-9">
            <img
              src="/logo_eces.png"
              alt="Logo de l'ECES"
              className="h-14 w-14 object-contain mx-auto mb-5 drop-shadow-[0_10px_25px_rgba(107,119,248,0.25)]"
            />
            <span className="eyebrow justify-center mb-4"><span className="w-7 h-px bg-[#9AA5FF]" /> Accès restreint</span>
            <h1 className="display-font text-4xl sm:text-5xl tracking-tight text-[#F4F2FF] mb-3">Administration</h1>
            <p className="text-slate-400 font-light">Espace réservé aux administrateurs de CoursECES.</p>
          </div>

          <div className="glass-card p-8 sm:p-9">
            {message.text && message.type === 'error' && (
              <div className="mb-6 flex items-center gap-3 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {message.text}
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-6">
              <div>
                <label htmlFor="admin-key" className="block text-xs font-medium text-slate-300 mb-2">Clé d'administration</label>
                <div className="relative">
                  <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    id="admin-key"
                    type="password"
                    value={adminKey}
                    onChange={(e) => setAdminKey(e.target.value)}
                    className="dark-input pl-10"
                    placeholder="Entrez la clé admin"
                    autoComplete="current-password"
                    required
                  />
                </div>
              </div>

              <button type="submit" disabled={verifying} className="btn-primary w-full disabled:opacity-60">
                {verifying ? (
                  <><span className="w-4 h-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> Vérification...</>
                ) : (
                  <><Shield className="w-4 h-4" /> Accéder à l'administration</>
                )}
              </button>
            </form>

            <div className="hairline my-7" />
            <div className="text-center">
              <Link to="/" className="text-sm text-[#9AA5FF] hover:text-[#AAB3FF] transition-colors">
                ← Retour à l'accueil
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#08080E] overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="orb absolute -top-52 left-1/3 w-[30rem] h-[30rem] bg-indigo-700/10" />
        <div className="grid-pattern absolute inset-0 opacity-40" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* En-tête */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
          <div>
            <span className="eyebrow mb-5"><span className="w-8 h-px bg-[#9AA5FF]" /> Console de gestion</span>
            <h1 className="display-font text-4xl sm:text-5xl lg:text-6xl tracking-tight text-[#F4F2FF] mb-4">
              Administration
            </h1>
            <p className="text-slate-400 font-light">Gérez les enseignants, les filières et l'accès à la plateforme.</p>
          </div>
          <button onClick={handleLogout} className="btn-ghost self-start lg:self-auto">
            <LogOut className="w-4 h-4" />
            Déconnexion
          </button>
        </div>

        {message.text && (
          <div className={`mb-8 flex items-center gap-3 rounded-lg border px-4 py-3 text-sm ${
            message.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
              : 'bg-red-500/10 border-red-500/20 text-red-300'
          }`} role="status">
            {message.type === 'success'
              ? <CheckCircle2 className="w-5 h-5 shrink-0" />
              : <AlertCircle className="w-5 h-5 shrink-0" />}
            <span className="flex-1">{message.text}</span>
            <button
              onClick={() => setMessage({ type: '', text: '' })}
              aria-label="Fermer la notification"
              className="opacity-60 hover:opacity-100 transition-opacity"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Indicateurs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
          {stats.map(({ label, value, icon: Icon, hint }, index) => (
            <div key={label} className="course-enter glass-card p-6" style={{ animationDelay: `${index * 70}ms` }}>
              <div className="flex items-center justify-between mb-6">
                <span className="text-[10px] uppercase tracking-[0.2em] text-slate-400">{label}</span>
                <Icon className="w-4 h-4 text-[#9AA5FF]/70" />
              </div>
              <p className={`display-font leading-none text-[#F4F2FF] mb-2 ${typeof value === 'string' ? 'text-3xl' : 'text-5xl'}`}>
                {value}
              </p>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">{hint}</p>
            </div>
          ))}
        </div>

        {/* Panneau principal */}
        <div className="glass-card overflow-hidden">
          <div className="flex border-b border-white/10">
            {(['teachers', 'fields'] as const).map((tab) => {
              const count = tab === 'teachers' ? teachers.length : fields.length;
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`relative flex-1 px-6 py-5 text-xs font-semibold uppercase tracking-[0.18em] transition-colors ${
                    activeTab === tab ? 'text-[#AAB3FF]' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="flex items-center justify-center gap-2">
                    {tab === 'teachers' ? 'Enseignants' : 'Filières'}
                    <span className={`font-mono text-[10px] px-2 py-0.5 rounded-full ${
                      activeTab === tab ? 'bg-[#6B77F8]/15 text-[#9AA5FF]' : 'bg-white/5 text-slate-400'
                    }`}>{count}</span>
                  </span>
                  {activeTab === tab && <span className="absolute bottom-0 left-1/4 right-1/4 h-px bg-[#6B77F8]" />}
                </button>
              );
            })}
          </div>

          <div className="p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between mb-7">
              <div>
                <h2 className="display-font text-2xl text-[#F4F2FF]">
                  {activeTab === 'teachers' ? 'Corps enseignant' : 'Catalogue des filières'}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {activeTab === 'teachers'
                    ? `${visibleTeachers.length} enseignant(s) affiché(s)`
                    : `${visibleFields.length} filière(s) affichée(s)`}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="search"
                    aria-label="Rechercher"
                    placeholder={activeTab === 'teachers' ? 'Rechercher un enseignant...' : 'Rechercher une filière...'}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#0D0E18] border border-white/10 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/50 focus:border-indigo-400/40 transition-colors"
                  />
                </div>
                <button
                  onClick={() => handleOpenModal(activeTab === 'teachers' ? 'teacher' : 'field')}
                  className="btn-primary justify-center"
                >
                  <Plus className="w-4 h-4" />
                  Ajouter
                </button>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-28 rounded-xl border border-white/10 bg-white/[0.02] animate-pulse" />
                ))}
              </div>
            ) : activeTab === 'teachers' ? (
              visibleTeachers.length === 0 ? (
                <div className="py-16 text-center">
                  <Users className="w-10 h-10 text-slate-400 mx-auto mb-4" />
                  <p className="text-slate-400 font-light">{query ? 'Aucun enseignant ne correspond à votre recherche.' : 'Aucun enseignant enregistré.'}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {visibleTeachers.map((teacher, index) => (
                    <div
                      key={teacher.id}
                      className="course-enter group flex items-center gap-4 rounded-xl border border-white/[0.08] bg-white/[0.02] p-5 transition-all hover:border-[#6B77F8]/35 hover:bg-white/[0.04]"
                      style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
                    >
                      <div className="w-11 h-11 shrink-0 rounded-full border border-[#6B77F8]/30 bg-[#6B77F8]/10 grid place-items-center display-font text-lg text-[#AAB3FF]">
                        {teacher.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-[#F4F2FF] truncate">{teacher.name}</h3>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-xs text-slate-400">
                          <span className="flex items-center gap-1.5"><Mail className="w-3 h-3" />{teacher.email}</span>
                          {teacher.phone && <span className="flex items-center gap-1.5"><Phone className="w-3 h-3" />{teacher.phone}</span>}
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <button
                          onClick={() => handleOpenModal('teacher', teacher)}
                          aria-label={`Modifier ${teacher.name}`}
                          className="p-2 rounded-lg text-indigo-300/80 hover:bg-indigo-500/10 hover:text-indigo-200 transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete('teacher', teacher.id)}
                          aria-label={`Supprimer ${teacher.name}`}
                          className="p-2 rounded-lg text-red-400/70 hover:bg-red-500/10 hover:text-red-300 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : visibleFields.length === 0 ? (
              <div className="py-16 text-center">
                <Layers className="w-10 h-10 text-slate-400 mx-auto mb-4" />
                <p className="text-slate-400 font-light">{query ? 'Aucune filière ne correspond à votre recherche.' : 'Aucune filière enregistrée.'}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleFields.map((field, index) => (
                  <div
                    key={field.id}
                    className="course-enter group flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.02] p-5 transition-all hover:border-[#6B77F8]/35 hover:bg-white/[0.04]"
                    style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="font-mono text-xs text-[#9AA5FF]/70">{String(index + 1).padStart(2, '0')}</span>
                      <h3 className="display-font text-lg text-[#F4F2FF] truncate">{field.name}</h3>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        onClick={() => handleOpenModal('field', field)}
                        aria-label={`Modifier ${field.name}`}
                        className="p-2 rounded-lg text-indigo-300/80 hover:bg-indigo-500/10 hover:text-indigo-200 transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete('field', field.id)}
                        aria-label={`Supprimer ${field.name}`}
                        className="p-2 rounded-lg text-red-400/70 hover:bg-red-500/10 hover:text-red-300 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modale */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-modal-title"
            className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#0D0E18]/95 shadow-2xl shadow-black/70"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#0D0E18]/95 backdrop-blur-xl px-7 py-6">
              <div>
                <span className="eyebrow mb-2"><span className="w-6 h-px bg-[#9AA5FF]" /> {modalType === 'teacher' ? 'Enseignant' : 'Filière'}</span>
                <h2 id="admin-modal-title" className="display-font text-2xl text-[#F4F2FF]">
                  {editingItem
                    ? `Modifier ${modalType === 'teacher' ? "l'enseignant" : 'la filière'}`
                    : `Ajouter ${modalType === 'teacher' ? 'un enseignant' : 'une filière'}`}
                </h2>
              </div>
              <button
                onClick={handleCloseModal}
                aria-label="Fermer"
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 p-7">
              <div>
                <label htmlFor="admin-name" className="block text-xs font-medium text-slate-300 mb-2">
                  Nom {modalType === 'teacher' ? 'complet' : 'de la filière'} *
                </label>
                <input
                  id="admin-name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="dark-input"
                  required
                />
              </div>

              {modalType === 'teacher' && (
                <>
                  <div>
                    <label htmlFor="admin-email" className="block text-xs font-medium text-slate-300 mb-2">Email *</label>
                    <input
                      id="admin-email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="dark-input"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="admin-phone" className="block text-xs font-medium text-slate-300 mb-2">Numéro de téléphone</label>
                    <input
                      id="admin-phone"
                      type="text"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="dark-input"
                    />
                  </div>

                  <div>
                    <label htmlFor="admin-password" className="block text-xs font-medium text-slate-300 mb-2">
                      Mot de passe {!editingItem && '*'}
                    </label>
                    <input
                      id="admin-password"
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="dark-input"
                      autoComplete="new-password"
                      required={!editingItem}
                    />
                    {editingItem && (
                      <p className="text-[11px] text-slate-400 mt-2">Laissez vide pour conserver le mot de passe actuel.</p>
                    )}
                  </div>
                </>
              )}

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button type="button" onClick={handleCloseModal} className="btn-ghost flex-1 justify-center">
                  Annuler
                </button>
                <button type="submit" className="btn-primary flex-1">
                  <CheckCircle2 className="w-4 h-4" />
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
