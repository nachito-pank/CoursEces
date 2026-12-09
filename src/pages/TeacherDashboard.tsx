import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Plus, Edit2, Trash2, Upload, X, ChevronDown, Search, BookOpen, Layers,
  CalendarDays, GraduationCap, FileText, Check, UploadCloud,
  CheckCircle2, AlertCircle, SlidersHorizontal,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Course, CourseField, Field, COURSE_LEVELS } from '../lib/supabase';
import { getErrorMessage } from '../lib/utils';

export function TeacherDashboard() {
  const { teacher } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [fields, setFields] = useState<Field[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    field_ids: [] as string[],
    level: 'Licence 1',
    file: null as File | null,
  });
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [fieldSearch, setFieldSearch] = useState('');
  const [openFieldsDropdown, setOpenFieldsDropdown] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [courseSearch, setCourseSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const fieldsDropdownRef = useRef<HTMLDivElement>(null);

  const showMessage = useCallback((type: string, text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  }, []);

  const loadData = useCallback(async () => {
    if (!teacher) return;

    setLoading(true);
    try {
      const { data: fieldsData } = await supabase
        .from('fields')
        .select('*')
        .order('name');

      const { data: coursesData } = await supabase
        .from('courses')
        .select(`
          *,
          teacher:teachers(id, name, email, phone, created_at),
          course_fields(
            id,
            field_id,
            field:fields(*)
          )
        `)
        .eq('teacher_id', teacher.id)
        .order('created_at', { ascending: false });

      if (fieldsData) setFields(fieldsData);
      if (coursesData) setCourses(coursesData);
    } catch {
      showMessage('error', 'Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  }, [teacher, showMessage]);

  useEffect(() => {
    if (!teacher) {
      window.history.pushState({}, '', '/teacher/login');
      window.dispatchEvent(new PopStateEvent('popstate'));
      return;
    }
    loadData();
  }, [teacher, loadData]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (fieldsDropdownRef.current && !fieldsDropdownRef.current.contains(event.target as Node)) {
        setOpenFieldsDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOpenModal = (course?: Course) => {
    if (course) {
      setEditingCourse(course);
      const fieldIds = course.course_fields?.map((cf: CourseField) => cf.field_id) || [];
      setFormData({
        title: course.title,
        description: course.description,
        field_ids: fieldIds,
        level: course.level,
        file: null,
      });
      setSelectedFileName(course.file_name || null);
    } else {
      setEditingCourse(null);
      setFormData({
        title: '',
        description: '',
        field_ids: [],
        level: 'Licence 1',
        file: null,
      });
      setSelectedFileName(null);
    }
    setShowModal(true);
  };

  const handleCloseModal = useCallback(() => {
    setShowModal(false);
    setEditingCourse(null);
    setFormData({
      title: '',
      description: '',
      field_ids: [],
      level: 'Licence 1',
      file: null,
    });
    setSelectedFileName(null);
    setFieldSearch('');
    setOpenFieldsDropdown(false);
  }, []);

  useEffect(() => {
    if (!showModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleCloseModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showModal, handleCloseModal]);

  const getFileType = (file: File): string => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') return 'PDF';
    if (['doc', 'docx'].includes(ext || '')) return 'Word';
    if (['ppt', 'pptx'].includes(ext || '')) return 'PowerPoint';
    if (['xls', 'xlsx'].includes(ext || '')) return 'Excel';
    return 'Autre';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacher) return;

    setUploading(true);

    try {
      let fileUrl = editingCourse?.file_url || '';
      let fileName = editingCourse?.file_name || '';
      let fileType = editingCourse?.file_type || '';

      if (formData.file) {
        const fileExt = formData.file.name.split('.').pop();
        const filePath = `${teacher.id}/${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('courses')
          .upload(filePath, formData.file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('courses')
          .getPublicUrl(filePath);

        fileUrl = publicUrl;
        fileName = formData.file.name;
        fileType = getFileType(formData.file);
      }

      const courseData = {
        title: formData.title,
        description: formData.description,
        level: formData.level,
        teacher_id: teacher.id,
        file_url: fileUrl,
        file_name: fileName,
        file_type: fileType,
      };

      let courseId = editingCourse?.id;

      if (editingCourse) {
        const { error } = await supabase
          .from('courses')
          .update(courseData)
          .eq('id', editingCourse.id);

        if (error) throw error;

        await supabase
          .from('course_fields')
          .delete()
          .eq('course_id', editingCourse.id);
      } else {
        const { data: newCourse, error } = await supabase
          .from('courses')
          .insert([courseData])
          .select()
          .single();

        if (error) throw error;
        courseId = newCourse.id;
      }

      if (courseId && formData.field_ids.length > 0) {
        const courseFieldsData = formData.field_ids.map(fieldId => ({
          course_id: courseId,
          field_id: fieldId,
        }));

        const { error: cfError } = await supabase
          .from('course_fields')
          .insert(courseFieldsData);

        if (cfError) throw cfError;
      }

      showMessage('success', editingCourse ? 'Cours modifié avec succès' : 'Cours ajouté avec succès');

      handleCloseModal();
      loadData();
    } catch (error) {
      showMessage('error', getErrorMessage(error, 'Erreur lors de l\'enregistrement du cours'));
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (courseId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce cours ?')) return;

    try {
      const { error } = await supabase
        .from('courses')
        .delete()
        .eq('id', courseId);

      if (error) throw error;
      showMessage('success', 'Cours supprimé avec succès');
      loadData();
    } catch (error) {
      showMessage('error', getErrorMessage(error, 'Erreur lors de la suppression du cours'));
    }
  };

  if (!teacher) return null;

  const uniqueFields = new Set(
    courses.flatMap((course) => course.course_fields?.map((cf) => cf.field_id) ?? [])
  ).size;
  const uniqueLevels = new Set(courses.map((course) => course.level)).size;
  const lastAdded = courses.length
    ? new Date(courses[0].created_at).toLocaleDateString('fr-FR')
    : '—';

  const stats = [
    { label: 'Cours publiés', value: String(courses.length), icon: BookOpen, hint: 'Ressources en ligne' },
    { label: 'Filières couvertes', value: String(uniqueFields), icon: Layers, hint: 'Domaines enseignés' },
    { label: 'Niveaux', value: String(uniqueLevels), icon: GraduationCap, hint: 'Cycles concernés' },
    { label: 'Dernier ajout', value: lastAdded, icon: CalendarDays, hint: 'Publication récente' },
  ];

  const visibleCourses = courses.filter((course) => {
    const query = courseSearch.trim().toLowerCase();
    const matchesSearch =
      !query ||
      course.title.toLowerCase().includes(query) ||
      course.description.toLowerCase().includes(query) ||
      course.file_type.toLowerCase().includes(query) ||
      course.course_fields?.some((cf) => cf.field?.name.toLowerCase().includes(query));
    const matchesLevel = !levelFilter || course.level === levelFilter;
    return matchesSearch && matchesLevel;
  });

  const filteredFields = fields.filter((field) =>
    field.name.toLowerCase().includes(fieldSearch.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#08080E] px-4 sm:px-6 lg:px-8 py-10">
        <div className="max-w-7xl mx-auto">
          <div className="h-3 w-40 rounded bg-white/5 animate-pulse mb-5" />
          <div className="h-14 w-72 rounded bg-white/5 animate-pulse mb-10" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-32 rounded-xl border border-white/10 bg-white/[0.02] animate-pulse" />
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-72 rounded-xl border border-white/10 bg-white/[0.02] animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#08080E] overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="orb absolute -top-52 right-0 w-[28rem] h-[28rem] bg-indigo-600/10" />
        <div className="grid-pattern absolute inset-0 opacity-40" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* En-tête */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
          <div>
            <span className="eyebrow mb-5"><span className="w-8 h-px bg-[#9AA5FF]" /> Espace enseignant</span>
            <h1 className="display-font text-4xl sm:text-5xl lg:text-6xl tracking-tight text-[#F4F2FF] mb-4">
              Mes <span className="italic gradient-text">cours.</span>
            </h1>
            <p className="text-slate-400 font-light">
              Bienvenue, <span className="text-[#AAB3FF] font-medium">{teacher.name}</span>. Gérez vos ressources et suivez leur diffusion.
            </p>
          </div>
          <button onClick={() => handleOpenModal()} className="btn-primary self-start lg:self-auto">
            <Plus className="w-4 h-4" />
            Ajouter un cours
          </button>
        </div>

        {/* Message */}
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
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-white/[0.07] border border-white/[0.07] rounded-xl overflow-hidden mb-10">
          {stats.map(({ label, value, icon: Icon, hint }, index) => (
            <div key={label} className="course-enter bg-[#0A0A12] p-6 sm:p-7" style={{ animationDelay: `${index * 60}ms` }}>
              <div className="flex items-center justify-between mb-5">
                <span className="text-[10px] uppercase tracking-[0.2em] text-slate-400">{label}</span>
                <Icon className="w-4 h-4 text-[#9AA5FF]/70" />
              </div>
              <p className={`display-font leading-none text-[#F4F2FF] mb-3 ${value.length > 3 ? 'text-2xl' : 'text-4xl sm:text-5xl'}`}>
                {value}
              </p>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider">{hint}</p>
            </div>
          ))}
        </div>

        {/* Barre d'outils */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-7">
          <div className="flex items-center gap-3">
            <SlidersHorizontal className="w-4 h-4 text-[#9AA5FF]" />
            <h2 className="display-font text-2xl text-[#F4F2FF]">Bibliothèque personnelle</h2>
            <span className="text-xs text-slate-400 font-mono">{visibleCourses.length}</span>
          </div>
          <div className="flex w-full sm:w-auto flex-col sm:flex-row gap-3">
            <div className="relative flex-1 sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="search"
                aria-label="Rechercher dans mes cours"
                placeholder="Rechercher un cours..."
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#0D0E18] border border-white/10 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/50 focus:border-indigo-400/40 transition-colors"
              />
            </div>
            <select
              aria-label="Filtrer par niveau"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="sm:w-44 px-4 py-2.5 rounded-lg bg-[#0D0E18] border border-white/10 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400/50 focus:border-indigo-400/40 transition-colors cursor-pointer"
            >
              <option value="" className="bg-[#0D0E18]">Tous les niveaux</option>
              {COURSE_LEVELS.map((level) => (
                <option key={level} value={level} className="bg-[#0D0E18]">{level}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Cours */}
        {courses.length === 0 ? (
          <div className="glass-card p-14 text-center">
            <div className="w-16 h-16 rounded-full border border-[#6B77F8]/30 grid place-items-center mx-auto mb-6">
              <Upload className="w-7 h-7 text-[#6B77F8]" />
            </div>
            <h3 className="display-font text-2xl text-[#F4F2FF] mb-3">Votre bibliothèque est vide</h3>
            <p className="text-slate-400 font-light mb-7">Commencez par publier votre premier support de cours.</p>
            <button onClick={() => handleOpenModal()} className="btn-primary">
              <Plus className="w-4 h-4" />
              Ajouter un cours
            </button>
          </div>
        ) : visibleCourses.length === 0 ? (
          <div className="glass-card p-14 text-center">
            <Search className="w-10 h-10 text-slate-400 mx-auto mb-5" />
            <h3 className="display-font text-2xl text-[#F4F2FF] mb-2">Aucun cours ne correspond</h3>
            <p className="text-slate-400 font-light mb-6">Essayez un autre mot-clé ou un autre niveau.</p>
            <button
              onClick={() => { setCourseSearch(''); setLevelFilter(''); }}
              className="btn-ghost"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleCourses.map((course, index) => (
              <article
                key={course.id}
                className="course-enter group relative flex flex-col rounded-xl border border-white/[0.09] bg-white/[0.025] backdrop-blur-xl overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-[#6B77F8]/40 hover:shadow-2xl hover:shadow-black/50"
                style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
              >
                <div className="relative h-1.5 bg-gradient-to-r from-[#AAB3FF] via-[#6B77F8] to-[#202890]" />
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-start justify-between gap-3 mb-5">
                    <div className="flex flex-wrap gap-2">
                      {course.course_fields?.map((cf) => (
                        <span key={cf.id} className="px-2.5 py-1 bg-indigo-500/10 border border-indigo-400/20 text-indigo-300 text-[10px] font-semibold uppercase tracking-wider rounded-full">
                          {cf.field?.name}
                        </span>
                      ))}
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        onClick={() => handleOpenModal(course)}
                        aria-label={`Modifier ${course.title}`}
                        className="p-2 rounded-lg text-indigo-300/80 hover:bg-indigo-500/10 hover:text-indigo-200 transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(course.id)}
                        aria-label={`Supprimer ${course.title}`}
                        className="p-2 rounded-lg text-red-400/70 hover:bg-red-500/10 hover:text-red-300 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-slate-400 mb-3">
                    <FileText className="w-3.5 h-3.5" />
                    {course.file_type || 'Document'}
                  </div>

                  <h3 className="display-font text-xl text-[#F4F2FF] mb-3 line-clamp-2 group-hover:text-[#AAB3FF] transition-colors">
                    {course.title}
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed line-clamp-3 mb-6 font-light">
                    {course.description}
                  </p>

                  <div className="mt-auto pt-5 border-t border-white/[0.07] grid grid-cols-2 gap-3 text-xs text-slate-400">
                    <div>
                      <p className="text-[9px] uppercase tracking-[0.18em] text-slate-400 mb-1">Niveau</p>
                      <p className="text-[#9AA5FF]">{course.level}</p>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase tracking-[0.18em] text-slate-400 mb-1">Ajouté le</p>
                      <p>{new Date(course.created_at).toLocaleDateString('fr-FR')}</p>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Modale */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="course-modal-title"
            className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#0D0E18]/95 shadow-2xl shadow-black/70"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-white/10 bg-[#0D0E18]/95 backdrop-blur-xl px-7 py-6">
              <div>
                <span className="eyebrow mb-2">
                  <span className="w-6 h-px bg-[#9AA5FF]" />
                  {editingCourse ? 'Modification' : 'Nouvelle ressource'}
                </span>
                <h2 id="course-modal-title" className="display-font text-2xl text-[#F4F2FF]">
                  {editingCourse ? 'Modifier le cours' : 'Ajouter un cours'}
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

            <form onSubmit={handleSubmit} className="space-y-9 p-7">
              <section>
                <div className="flex items-center gap-3 mb-5">
                  <span className="font-mono text-xs text-[#9AA5FF]">01</span>
                  <span className="text-[10px] uppercase tracking-[0.25em] text-slate-400">Contenu</span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>
                <div className="space-y-5">
                  <div>
                    <label htmlFor="course-title" className="block text-xs font-medium text-slate-300 mb-2">Titre du cours *</label>
                    <input
                      id="course-title"
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="dark-input"
                      placeholder="Ex. Introduction aux réseaux"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="course-description" className="block text-xs font-medium text-slate-300 mb-2">Description *</label>
                    <textarea
                      id="course-description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={4}
                      className="dark-input resize-none"
                      placeholder="Présentez brièvement le contenu du support..."
                      required
                    />
                  </div>
                </div>
              </section>

              <section>
                <div className="flex items-center gap-3 mb-5">
                  <span className="font-mono text-xs text-[#9AA5FF]">02</span>
                  <span className="text-[10px] uppercase tracking-[0.25em] text-slate-400">Classification</span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>

                <div ref={fieldsDropdownRef} className="relative mb-5">
                  <label className="block text-xs font-medium text-slate-300 mb-2">Filières * (une ou plusieurs)</label>

                  {formData.field_ids.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-2">
                      {formData.field_ids.map((fieldId) => {
                        const field = fields.find((f) => f.id === fieldId);
                        return (
                          <span key={fieldId} className="inline-flex items-center gap-2 px-3 py-1.5 bg-indigo-500/10 border border-indigo-400/25 text-indigo-300 text-xs font-medium rounded-full">
                            {field?.name}
                            <button
                              type="button"
                              onClick={() => setFormData({ ...formData, field_ids: formData.field_ids.filter((id) => id !== fieldId) })}
                              aria-label={`Retirer ${field?.name}`}
                              className="hover:text-indigo-100 transition-colors"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setOpenFieldsDropdown(!openFieldsDropdown)}
                    aria-expanded={openFieldsDropdown}
                    className="w-full px-4 py-3 rounded-lg bg-[#0D0E18] border border-white/10 text-sm flex items-center justify-between hover:border-white/20 transition-colors"
                  >
                    <span className={formData.field_ids.length === 0 ? 'text-slate-400' : 'text-slate-200'}>
                      {formData.field_ids.length === 0
                        ? 'Sélectionner des filières...'
                        : `${formData.field_ids.length} filière(s) sélectionnée(s)`}
                    </span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${openFieldsDropdown ? 'rotate-180' : ''}`} />
                  </button>

                  {openFieldsDropdown && (
                    <div className="absolute top-full left-0 right-0 mt-2 z-20 rounded-lg border border-white/15 bg-[#0D0E18] shadow-2xl shadow-black/60">
                      <div className="p-3 border-b border-white/10">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <input
                            type="text"
                            aria-label="Rechercher une filière"
                            placeholder="Rechercher une filière..."
                            value={fieldSearch}
                            onChange={(e) => setFieldSearch(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#0D0E18] border border-white/10 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/50"
                          />
                        </div>
                      </div>
                      <div className="max-h-60 overflow-y-auto p-2 space-y-0.5">
                        {filteredFields.map((field) => (
                          <label key={field.id} className="flex items-center gap-3 cursor-pointer hover:bg-white/5 p-2 rounded transition-colors">
                            <input
                              type="checkbox"
                              checked={formData.field_ids.includes(field.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setFormData({ ...formData, field_ids: [...formData.field_ids, field.id] });
                                } else {
                                  setFormData({ ...formData, field_ids: formData.field_ids.filter((id) => id !== field.id) });
                                }
                              }}
                              className="w-4 h-4 rounded border-white/20 accent-indigo-400 focus:ring-2 focus:ring-indigo-400"
                              onClick={(e) => e.stopPropagation()}
                            />
                            <span className="text-sm text-slate-300">{field.name}</span>
                          </label>
                        ))}
                        {filteredFields.length === 0 && (
                          <p className="text-sm text-slate-400 p-3 text-center">Aucune filière trouvée</p>
                        )}
                      </div>
                    </div>
                  )}

                  {formData.field_ids.length === 0 && (
                    <p className="text-xs text-red-400 mt-2">Veuillez sélectionner au moins une filière</p>
                  )}
                </div>

                <div>
                  <label htmlFor="course-level" className="block text-xs font-medium text-slate-300 mb-2">Niveau *</label>
                  <select
                    id="course-level"
                    value={formData.level}
                    onChange={(e) => setFormData({ ...formData, level: e.target.value })}
                    className="dark-input cursor-pointer"
                    required
                  >
                    {COURSE_LEVELS.map((level) => (
                      <option key={level} value={level} className="bg-[#0D0E18] text-white">{level}</option>
                    ))}
                  </select>
                </div>
              </section>

              <section>
                <div className="flex items-center gap-3 mb-5">
                  <span className="font-mono text-xs text-[#9AA5FF]">03</span>
                  <span className="text-[10px] uppercase tracking-[0.25em] text-slate-400">Fichier</span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>
                <label htmlFor="course-file" className="group flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-8 text-center cursor-pointer hover:border-[#6B77F8]/50 hover:bg-[#6B77F8]/[0.04] transition-colors">
                  <span className="w-12 h-12 rounded-full border border-[#6B77F8]/30 grid place-items-center">
                    <UploadCloud className="w-5 h-5 text-[#6B77F8]" />
                  </span>
                  <span className="text-sm text-slate-300">
                    <span className="text-[#AAB3FF] font-medium">Parcourir</span> ou déposer votre fichier
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">PDF · Word · PowerPoint · Excel</span>
                  <input
                    id="course-file"
                    type="file"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setFormData({ ...formData, file });
                      if (file) setSelectedFileName(file.name);
                    }}
                    className="sr-only"
                    required={!editingCourse}
                  />
                </label>
                {selectedFileName && (
                  <div className="mt-3 flex items-center gap-3 rounded-lg border border-indigo-400/20 bg-indigo-500/[0.07] px-4 py-3">
                    <FileText className="w-4 h-4 text-indigo-300 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate text-sm text-indigo-200">
                        <span className="font-semibold text-indigo-300">Fichier :</span> {selectedFileName}
                      </p>
                      {!formData.file && editingCourse && (
                        <p className="text-[11px] text-indigo-300/70 mt-0.5">Laissez vide pour conserver le fichier actuel.</p>
                      )}
                    </div>
                  </div>
                )}
              </section>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button type="button" onClick={handleCloseModal} className="btn-ghost flex-1 justify-center">
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={uploading || formData.field_ids.length === 0}
                  className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                >
                  {uploading ? (
                    <><span className="w-4 h-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> Enregistrement...</>
                  ) : (
                    <><Check className="w-4 h-4" /> Enregistrer</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
