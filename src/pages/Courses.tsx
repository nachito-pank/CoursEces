import { useState, useEffect, useCallback, useRef } from 'react';
import { Search, Download, FileText, Filter, GraduationCap, Calendar, User, AlertCircle } from 'lucide-react';
import { supabase, Course, Field, COURSE_LEVELS } from '../lib/supabase';

/** Nombre de cours affichés immédiatement, avant le chargement du reste. */
const FIRST_PAGE = 6;

const COURSE_SELECT = `
  *,
  teacher:teachers(id, name, email, phone, created_at),
  course_fields(
    id,
    field_id,
    field:fields(*)
  )
`;

/** Fusionne deux listes en conservant l'ordre et en écartant les doublons. */
function mergeCourses(current: Course[], incoming: Course[]): Course[] {
  const seen = new Set(current.map((course) => course.id));
  return [...current, ...incoming.filter((course) => !seen.has(course.id))];
}

/** Récupère le filtre de recherche transmis par un lien (ex. /courses?search=Java). */
function getSearchFromUrl(): string {
  const params = new URLSearchParams(window.location.search);
  return (params.get('search') ?? params.get('q') ?? '').slice(0, 120);
}

export function Courses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [fields, setFields] = useState<Field[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [fieldsLoading, setFieldsLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState(getSearchFromUrl);
  const [selectedField, setSelectedField] = useState<string>('');
  const [selectedLevel, setSelectedLevel] = useState<string>('');
  const cancelledRef = useRef(false);

  const loadData = useCallback(async () => {
    cancelledRef.current = false;
    setCoursesLoading(true);
    setFieldsLoading(true);
    setError('');

    // Les deux requêtes partent en parallèle : les cours n'attendent pas les filières.
    const fieldsRequest = (async () => {
      try {
        const { data, error } = await supabase
          .from('fields')
          .select('*')
          .order('name');

        if (cancelledRef.current) return;
        if (error) throw error;
        setFields(data ?? []);
      } catch (err) {
        console.error('Erreur lors du chargement des filières:', err);
      } finally {
        if (!cancelledRef.current) setFieldsLoading(false);
      }
    })();

    const coursesRequest = (async () => {
      try {
        // 1) Première page : affichée dès qu'elle arrive.
        const { data: firstPage, error } = await supabase
          .from('courses')
          .select(COURSE_SELECT)
          .order('created_at', { ascending: false })
          .limit(FIRST_PAGE);

        if (cancelledRef.current) return;
        if (error) throw error;

        const initial = firstPage ?? [];
        setCourses(initial);
        setCoursesLoading(false);

        // 2) Le reste en arrière-plan, sans bloquer l'affichage.
        if (initial.length === FIRST_PAGE) {
          setLoadingMore(true);
          const { data: allCourses, error: restError } = await supabase
            .from('courses')
            .select(COURSE_SELECT)
            .order('created_at', { ascending: false });

          if (cancelledRef.current) return;
          if (restError) throw restError;
          setCourses((current) => mergeCourses(current, allCourses ?? []));
        }
      } catch (err) {
        console.error('Erreur lors du chargement des cours:', err);
        if (!cancelledRef.current) setError('Impossible de charger les cours. Réessayez.');
      } finally {
        if (!cancelledRef.current) {
          setCoursesLoading(false);
          setLoadingMore(false);
        }
      }
    })();

    await Promise.all([fieldsRequest, coursesRequest]);
  }, []);

  useEffect(() => {
    loadData();
    return () => { cancelledRef.current = true; };
  }, [loadData]);

  // Garde le filtre synchronisé quand on arrive avec ?search=... ou qu'on revient en arrière.
  useEffect(() => {
    const syncSearchFromUrl = () => setSearchTerm(getSearchFromUrl());
    window.addEventListener('popstate', syncSearchFromUrl);
    return () => window.removeEventListener('popstate', syncSearchFromUrl);
  }, []);

  const filteredCourses = courses.filter((course) => {
    const courseFieldNames = course.course_fields?.map(cf => cf.field?.name || '').join(' ') || '';

    const matchesSearch =
      course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.teacher?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      courseFieldNames.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesField = !selectedField ||
      course.course_fields?.some(cf => cf.field_id === selectedField);

    const matchesLevel = !selectedLevel || course.level === selectedLevel;

    return matchesSearch && matchesField && matchesLevel;
  });

  const getFileIcon = (fileType: string) => {
    const type = fileType.toLowerCase();
    if (type.includes('pdf')) return '📄';
    if (type.includes('word') || type.includes('doc')) return '📝';
    if (type.includes('powerpoint') || type.includes('ppt')) return '📊';
    if (type.includes('excel') || type.includes('xls')) return '📈';
    return '📁';
  };

  const getFileTypeColor = (fileType: string) => {
    const type = fileType.toLowerCase();
    if (type.includes('pdf')) return 'bg-red-500/15 text-red-300';
    if (type.includes('word') || type.includes('doc')) return 'bg-blue-500/15 text-blue-300';
    if (type.includes('powerpoint') || type.includes('ppt')) return 'bg-indigo-500/15 text-indigo-300';
    if (type.includes('excel') || type.includes('xls')) return 'bg-emerald-500/15 text-emerald-300';
    return 'bg-slate-500/15 text-slate-300';
  };

  const handleDownload = async (course: Course) => {
    try {
      const link = document.createElement('a');
      link.href = course.file_url;
      link.download = course.file_name;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Erreur lors du téléchargement:', err);
      alert('Erreur lors du téléchargement du fichier');
    }
  };

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedField('');
    setSelectedLevel('');

    const url = new URL(window.location.href);
    url.searchParams.delete('search');
    url.searchParams.delete('q');
    window.history.replaceState({}, '', `${url.pathname}${url.search}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#08080E] via-[#0A0B18] to-[#08080E]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">
            Bibliothèque de Cours
          </h1>
          <p className="text-slate-400 mb-6">
            Explorez notre collection de ressources pédagogiques
          </p>

          <div className="bg-[#0D0E18]/90 border border-white/10 backdrop-blur-xl rounded-xl shadow-lg shadow-black/40 p-4 sm:p-6 space-y-4">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Rechercher par titre, enseignant ou filière..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-[#0D0E18] border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 transition-all"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <div className="sm:w-48 relative">
                  <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                  <select
                    aria-label="Filtrer par filière"
                    value={selectedField}
                    onChange={(e) => setSelectedField(e.target.value)}
                    disabled={fieldsLoading}
                    className="w-full pl-10 pr-4 py-3 bg-[#0D0E18] border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 appearance-none cursor-pointer transition-all disabled:opacity-50 disabled:cursor-wait"
                  >
                    <option value="" className="bg-[#0D0E18] text-white">
                      {fieldsLoading ? 'Chargement des filières...' : 'Toutes les filières'}
                    </option>
                    {fields.map((field) => (
                      <option key={field.id} value={field.id} className="bg-[#0D0E18] text-white">
                        {field.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:w-48 relative">
                  <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                  <select
                    aria-label="Filtrer par niveau"
                    value={selectedLevel}
                    onChange={(e) => setSelectedLevel(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-[#0D0E18] border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 appearance-none cursor-pointer transition-all"
                  >
                    <option value="" className="bg-[#0D0E18] text-white">Tous les niveaux</option>
                    {COURSE_LEVELS.map((level) => (
                      <option key={level} value={level} className="bg-[#0D0E18] text-white">
                        {level}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <div className="flex items-center gap-2 text-sm text-slate-400 font-medium">
                {coursesLoading ? (
                  <>
                    <span className="inline-block w-3.5 h-3.5 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent" />
                    Chargement des cours...
                  </>
                ) : (
                  <>
                    {filteredCourses.length} cours {filteredCourses.length > 1 ? 'trouvés' : 'trouvé'}
                    {loadingMore && (
                      <span className="text-xs text-indigo-300/70">(chargement de la suite...)</span>
                    )}
                  </>
                )}
              </div>
              {(searchTerm || selectedField || selectedLevel) && (
                <button
                  onClick={resetFilters}
                  className="text-sm text-indigo-300 hover:text-indigo-200 font-medium"
                >
                  Réinitialiser les filtres
                </button>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 flex items-center gap-3 bg-red-500/10 border border-red-500/25 text-red-300 rounded-lg px-4 py-3 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span className="flex-1">{error}</span>
            <button
              onClick={loadData}
              className="px-3 py-1.5 rounded-md border border-red-400/30 hover:bg-red-500/10 transition-colors font-medium"
            >
              Réessayer
            </button>
          </div>
        )}

        {coursesLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" role="status" aria-label="Chargement des cours" aria-busy="true">
            {Array.from({ length: FIRST_PAGE }).map((_, index) => (
              <div
                key={index}
                className="bg-[#0D0E18]/90 border border-white/10 rounded-xl overflow-hidden animate-pulse"
              >
                <div className="h-2 bg-white/5" />
                <div className="p-6 space-y-4">
                  <div className="flex gap-3 items-center">
                    <div className="w-10 h-10 rounded-lg bg-white/5" />
                    <div className="h-5 w-20 rounded-full bg-white/5" />
                  </div>
                  <div className="h-3 w-28 rounded bg-white/5" />
                  <div className="h-6 w-3/4 rounded bg-white/5" />
                  <div className="h-3 w-full rounded bg-white/5" />
                  <div className="h-3 w-5/6 rounded bg-white/5" />
                  <div className="space-y-2 pt-2">
                    <div className="h-3 w-2/3 rounded bg-white/5" />
                    <div className="h-3 w-1/2 rounded bg-white/5" />
                    <div className="h-3 w-1/2 rounded bg-white/5" />
                  </div>
                  <div className="h-11 rounded-lg bg-white/5" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="bg-[#0D0E18]/90 border border-white/10 backdrop-blur-xl rounded-xl shadow-lg shadow-black/40 p-12 text-center">
            <FileText className="w-16 h-16 text-slate-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-slate-100 mb-2">
              Aucun cours trouvé
            </h2>
            <p className="text-slate-400">
              Essayez de modifier vos critères de recherche
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course, index) => (
              <div
                key={course.id}
                className="course-enter bg-[#0D0E18]/90 border border-white/10 backdrop-blur-xl rounded-xl shadow-lg shadow-black/40 hover:shadow-2xl hover:shadow-black/50 transition-all duration-300 overflow-hidden group"
                style={{ animationDelay: `${Math.min(index, FIRST_PAGE) * 45}ms` }}
              >
                <div className="h-2 bg-gradient-to-r from-indigo-300 to-indigo-400"></div>

                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="text-4xl transform group-hover:scale-110 transition-transform">
                        {getFileIcon(course.file_type)}
                      </div>
                      <div className={`px-3 py-1 ${getFileTypeColor(course.file_type)} text-xs font-bold rounded-full`}>
                        {course.file_type}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-3">
                    {course.course_fields?.map((cf) => (
                      <span
                        key={cf.id}
                        className="px-3 py-1 bg-gradient-to-r from-indigo-300 to-indigo-400 text-[#08080E] text-xs font-semibold rounded-full shadow-sm"
                      >
                        {cf.field?.name}
                      </span>
                    ))}
                  </div>

                  <h2 className="text-xl font-bold text-white mb-2 line-clamp-2 group-hover:text-indigo-300 transition-colors">
                    {course.title}
                  </h2>

                  <p className="text-slate-400 text-sm mb-4 line-clamp-2 leading-relaxed">
                    {course.description}
                  </p>

                  <div className="space-y-2 mb-4 pb-4 border-b border-white/10">
                    <div className="flex items-center text-slate-300 text-sm">
                      <User className="w-4 h-4 mr-2 text-slate-400" />
                      <span className="font-medium mr-1">Enseignant:</span>
                      <span className="truncate">{course.teacher?.name}</span>
                    </div>
                    <div className="flex items-center text-slate-300 text-sm">
                      <GraduationCap className="w-4 h-4 mr-2 text-slate-400" />
                      <span className="font-medium mr-1">Niveau:</span>
                      <span className="text-indigo-300 font-semibold">{course.level}</span>
                    </div>
                    <div className="flex items-center text-slate-300 text-sm">
                      <Calendar className="w-4 h-4 mr-2 text-slate-400" />
                      <span className="font-medium mr-1">Ajouté le:</span>
                      <span>{new Date(course.created_at).toLocaleDateString('fr-FR')}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDownload(course)}
                    className="w-full flex items-center justify-center space-x-2 bg-gradient-to-r from-indigo-300 to-indigo-400 hover:from-indigo-200 hover:to-indigo-300 text-[#08080E] py-3 rounded-lg transition-all duration-300 font-semibold shadow-md shadow-black/30 hover:shadow-lg hover:shadow-black/40 transform hover:-translate-y-0.5"
                  >
                    <Download className="w-5 h-5" />
                    <span>Télécharger</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
