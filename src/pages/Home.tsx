import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import {
  ArrowUpRight,
  ArrowRight,
  BookOpen,
  Download,
  FileText,
  GraduationCap,
  Quote,
  Sparkles,
} from 'lucide-react';
import { Link } from '../components/Link';

export function Home() {
  const reduceMotion = useReducedMotion();
  const storyRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({ target: storyRef, offset: ['start center', 'end center'] });
  const progress = useSpring(scrollYProgress, { stiffness: 80, damping: 26, restDelta: 0.001 });
  const scaleY = useTransform(progress, [0, 1], [0, 1]);

  const reveal = (delay = 0) => ({
    initial: reduceMotion ? undefined : { opacity: 0, y: 34 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.18 },
    transition: { duration: 0.85, delay, ease: [0.22, 1, 0.36, 1] as const },
  });

  const heroReveal = (delay: number) => ({
    initial: reduceMotion ? undefined : { opacity: 0, y: 28 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] as const },
  });

  const chapters = [
    {
      number: '01',
      label: 'La découverte',
      title: 'Explorer',
      text: 'Une bibliothèque vivante, organisée par filière, niveau et enseignant. Chaque ressource est là pour être trouvée, pas cherchée.',
      detail: '500+ ressources référencées',
    },
    {
      number: '02',
      label: 'L’appropriation',
      title: 'Télécharger',
      text: 'PDF, documents Word, présentations, tableurs : le support d’origine, en un geste. Sans compte, sans attente, sans détour.',
      detail: 'Accès immédiat · 24h/24',
    },
    {
      number: '03',
      label: 'La maîtrise',
      title: 'Progresser',
      text: 'Révisez à votre rythme, d’un écran à l’autre. Ce qui compte, c’est le savoir — pas le contenant dans lequel il arrive.',
      detail: 'Sur tous vos appareils',
    },
  ];

  const selection = [
    { n: '01', title: 'Base de données', field: 'Génie Informatique', level: 'Licence 1', type: 'PDF', tone: 'from-[#2a2415] via-[#15140f] to-[#08080E]' },
    { n: '02', title: 'Java avancé', field: 'Informatique', level: 'Licence 2', type: 'PDF', tone: 'from-[#1e2119] via-[#11130f] to-[#08080E]' },
    { n: '03', title: 'Data Science', field: 'Data Science', level: 'Master 1', type: 'PPT', tone: 'from-[#241d14] via-[#141109] to-[#08080E]' },
  ];

  const stats = [
    { value: '500', suffix: '+', label: 'Supports de cours' },
    { value: '15', suffix: '', label: 'Filières couvertes' },
    { value: '50', suffix: '+', label: 'Enseignants contributeurs' },
    { value: '95', suffix: '%', label: 'Étudiants satisfaits' },
  ];

  const fields = [
    'Génie Informatique', 'Informatique', 'Data Science', 'Mathématiques',
    'Économie', 'Gestion', 'Droit', 'Langues', 'Sciences', 'Communication',
  ];

  const marqueeItems = ['500+ COURS', '15 FILIÈRES', '7 NIVEAUX', 'ACCÈS LIBRE', '100% EN LIGNE'];

  return (
    <div className="relative overflow-hidden bg-[#08080E]">
      {/* Décor */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="orb absolute -top-52 -left-40 w-[34rem] h-[34rem] bg-[#141A73]/25" />
        <div className="orb absolute top-10 -right-40 w-[30rem] h-[30rem] bg-[#6B77F8]/10" style={{ animationDelay: '-5s' }} />
        <div className="grid-pattern absolute inset-0" />
      </div>

      {/* HÉRO */}
      <section className="relative max-w-7xl mx-auto px-6 pt-24 pb-20 lg:pt-32 lg:pb-28 grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-14 lg:gap-10 items-center">
        <div className="relative z-10">
          <motion.div {...heroReveal(0)} className="eyebrow mb-9">
            <span className="w-10 h-px bg-[#9AA5FF]" />
            École Communautaire de l’Enseignement Supérieur
          </motion.div>

          <motion.h1
            {...heroReveal(0.1)}
            className="display-font text-[clamp(3.6rem,8.5vw,7.5rem)] leading-[0.92] tracking-[-0.055em] text-[#F4F2FF] mb-8"
          >
            Le savoir,<br />
            dans sa plus<br />
            <span className="italic gradient-text">belle forme.</span>
          </motion.h1>

          <motion.p
            {...heroReveal(0.2)}
            className="text-base sm:text-lg text-slate-400 leading-relaxed max-w-lg mb-10 font-light"
          >
            CoursECES est la bibliothèque numérique de l’ECES. Une collection de ressources
            pédagogiques pensée pour être consultée, téléchargée et partagée — simplement.
          </motion.p>

          <motion.div {...heroReveal(0.3)} className="flex flex-col sm:flex-row gap-4">
            <Link to="/courses" className="btn-primary group">
              <BookOpen className="w-4 h-4" />
              Explorer la collection
              <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
            <Link to="/teacher/login" className="btn-ghost">
              <GraduationCap className="w-4 h-4" />
              Espace enseignant
            </Link>
          </motion.div>

          <motion.div {...heroReveal(0.45)} className="mt-16 flex items-center gap-4 text-[10px] uppercase tracking-[0.3em] text-slate-500">
            <span className="w-12 h-px bg-white/15 relative overflow-hidden">
              <span className="absolute inset-0 bg-[#6B77F8] pulse-line" />
            </span>
            Faites défiler
          </motion.div>
        </div>

        {/* Monolithe 3D */}
        <motion.div
          initial={reduceMotion ? undefined : { opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
        >
          <div className="led-border aspect-square">
            <img
              src="https://github.com/nachito-pank/cours-eces/blob/main/public/Logo/logo.jpg"
              alt="École de l'Excellence"
              className="object-cover w-full h-full"
            />
          </div>
        </motion.div>
      </section>

      {/* Section statistiques */}
      <section
        data-aos="fade-up"
        className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {[
          { icon: BookOpen, color: "blue", label: "Cours disponibles", value: "500+" },
          { icon: Users, color: "green", label: "Enseignants qualifiés", value: "50+" },
          { icon: Award, color: "orange", label: "Filières d'études", value: "15" },
          { icon: TrendingUp, color: "red", label: "Taux de réussite", value: "95%" },
        ].map(({ icon: Icon, color, label, value }, i) => (
          <motion.div
            animate={reduceMotion ? undefined : { rotateY: [-14, 14, -14], rotateX: [5, -3, 5] }}
            transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
            className="monolith"
          >
            <div className="monolith-halo" />
            <div className="monolith-ring" />
            <div className="monolith-ring two spin-slow" />

            <div className="monolith-inner">
              <div className="monolith-plate back">
                <span className="monolith-word">ECES</span>
              </div>
              <div className="monolith-plate middle">
                <span className="monolith-word">ECES</span>
              </div>
              <div className="monolith-plate front">
                <div className="text-center px-6">
                  <p className="text-[9px] uppercase tracking-[0.42em] text-[#9AA5FF] mb-5">Bibliothèque numérique</p>
                  <p className="monolith-front-text">Cours<em>ECES</em></p>
                  <div className="w-12 h-px bg-[#6B77F8]/60 mx-auto my-6" />
                  <p className="text-[10px] uppercase tracking-[0.3em] text-slate-400">Édition 2026</p>
                </div>
              </div>
            </div>

            <motion.div
              animate={reduceMotion ? undefined : { y: [0, -12, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -left-4 sm:-left-10 top-16 glass-card !rounded-lg px-4 py-3 flex items-center gap-3"
            >
              <span className="w-8 h-8 rounded-full border border-[#6B77F8]/30 grid place-items-center">
                <Download className="w-3.5 h-3.5 text-[#6B77F8]" />
              </span>
              <div>
                <p className="text-[11px] font-semibold text-[#F4F2FF]">Ressource prête</p>
                <p className="text-[9px] text-slate-500 uppercase tracking-wider">Téléchargement</p>
              </div>
            </motion.div>

            <motion.div
              animate={reduceMotion ? undefined : { y: [0, 10, 0] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
              className="absolute -right-3 sm:-right-8 bottom-16 glass-card !rounded-lg px-4 py-3"
            >
              <p className="text-[9px] uppercase tracking-[0.28em] text-[#9AA5FF] mb-1">Collection</p>
              <p className="display-font text-lg text-[#F4F2FF]">500+ cours</p>
            </motion.div>
          </motion.div>
        </motion.div>
      </section>

      {/* BANDEAU */}
      <div className="relative border-y border-[#6B77F8]/15 bg-[#6B77F8]/[0.035] overflow-hidden py-5">
        <div className={`flex whitespace-nowrap ${reduceMotion ? '' : 'animate-marquee'}`}>
          {[0, 1].map((group) => (
            <div key={group} className="flex shrink-0 items-center">
              {marqueeItems.map((item) => (
                <span key={item} className="flex items-center gap-10 px-8 text-[11px] font-semibold uppercase tracking-[0.3em] text-[#9AA5FF]/80">
                  {item}
                  <span className="text-[#6B77F8]/40">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* MANIFESTE */}
      <section className="relative max-w-5xl mx-auto px-6 py-28 sm:py-36 text-center">
        <motion.div {...reveal()}>
          <Quote className="w-8 h-8 text-[#6B77F8]/60 mx-auto mb-8" />
          <h2 className="display-font text-3xl sm:text-5xl lg:text-6xl leading-[1.12] tracking-tight text-[#F4F2FF]">
            « L’éducation ne devrait jamais être un privilège
            <span className="text-[#6B77F8]"> d’accès</span>, mais une évidence
            <span className="text-[#6B77F8]"> de partage</span>. »
          </h2>
          <div className="hairline max-w-xs mx-auto my-10" />
          <p className="text-sm text-slate-500 uppercase tracking-[0.25em]">La philosophie CoursECES</p>
        </motion.div>
      </section>

      {/* STORYTELLING */}
      <section ref={storyRef} className="relative max-w-7xl mx-auto px-6 py-16 pb-32 grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-16">
        <div className="lg:sticky lg:top-32 self-start">
          <motion.div {...reveal()}>
            <span className="eyebrow mb-5"><span className="w-8 h-px bg-[#9AA5FF]" /> Notre approche</span>
            <h2 className="display-font text-4xl sm:text-5xl leading-tight text-[#F4F2FF] mb-6">
              Trois gestes.<br /><span className="italic text-[#6B77F8]">Une seule idée.</span>
            </h2>
            <p className="text-slate-400 leading-relaxed max-w-sm font-light">
              Retirer le superflu pour laisser toute la place à l’essentiel : le savoir,
              et la liberté d’y accéder.
            </p>
          </motion.div>

          <div className="hidden lg:flex gap-6 mt-14">
            <div className="w-px bg-white/10 rounded-full overflow-hidden">
              <motion.div className="w-full h-full bg-[#6B77F8] origin-top" style={{ scaleY }} />
            </div>
            <div className="space-y-8">
              {chapters.map((c) => (
                <div key={c.number} className="flex items-baseline gap-4 text-sm text-slate-500">
                  <span className="font-mono text-[#9AA5FF]/70">{c.number}</span>
                  <span>{c.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-28 lg:space-y-40">
          {chapters.map(({ number, label, title, text, detail }, index) => (
            <motion.div key={number} {...reveal()} className="relative">
              <div className="flex items-center gap-5 mb-8">
                <span className="display-font text-7xl text-[#6B77F8]/25 leading-none">{number}</span>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.3em] text-[#9AA5FF] mb-1">{label}</p>
                  <div className="w-16 h-px bg-[#6B77F8]/40" />
                </div>
              </div>
              <h3 className="display-font text-4xl sm:text-5xl text-[#F4F2FF] mb-5">{title}</h3>
              <p className="text-slate-400 text-lg leading-relaxed max-w-xl font-light mb-7">{text}</p>
              <span className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#9AA5FF] border border-[#6B77F8]/25 rounded-full px-4 py-2">
                <Sparkles className="w-3.5 h-3.5" />
                {detail}
              </span>
              {index < chapters.length - 1 && (
                <div aria-hidden className="absolute -bottom-20 left-0 w-px h-12 bg-gradient-to-b from-[#6B77F8]/40 to-transparent" />
              )}
            </motion.div>
          ))}
        </div>
      </section>

      {/* SÉLECTION */}
      <section className="relative max-w-7xl mx-auto px-6 py-20">
        <motion.div {...reveal()} className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
          <div>
            <span className="eyebrow mb-5"><span className="w-8 h-px bg-[#9AA5FF]" /> Sélection</span>
            <h2 className="display-font text-4xl sm:text-5xl text-[#F4F2FF]">Les cours <span className="italic text-[#6B77F8]">essentiels.</span></h2>
          </div>
          <Link to="/courses" className="inline-flex items-center gap-2 text-sm text-[#9AA5FF] hover:text-[#AAB3FF] transition-colors group">
            Voir toute la bibliothèque
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {selection.map(({ n, title, field, level, type, tone }, index) => (
            <motion.div
              key={n}
              {...reveal(index * 0.09)}
              whileHover={reduceMotion ? undefined : { y: -8 }}
              className="group relative rounded-xl overflow-hidden border border-white/[0.09] bg-white/[0.02] transition-colors hover:border-[#6B77F8]/40"
            >
              <div className={`relative h-56 bg-gradient-to-br ${tone} overflow-hidden`}>
                <div className="absolute inset-0 grid-pattern opacity-40" />
                <motion.div
                  animate={reduceMotion ? undefined : { rotate: 360 }}
                  transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
                  className="absolute -right-10 -top-10 w-44 h-44 rounded-full border border-[#6B77F8]/20"
                />
                <span className="absolute top-5 left-5 font-mono text-xs text-[#9AA5FF]">{n} / 03</span>
                <span className="absolute bottom-5 right-5 w-12 h-12 rounded-full border border-[#6B77F8]/30 grid place-items-center">
                  <FileText className="w-5 h-5 text-[#6B77F8]" />
                </span>
                <span className="absolute bottom-6 left-5 text-[10px] uppercase tracking-[0.3em] text-slate-500">{type}</span>
              </div>
              <div className="p-6">
                <p className="text-[10px] uppercase tracking-[0.25em] text-[#9AA5FF] mb-2">{field}</p>
                <h3 className="display-font text-2xl text-[#F4F2FF] mb-3">{title}</h3>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{level}</span>
                  <Link
                    to={`/courses?search=${encodeURIComponent(title)}`}
                    aria-label={`Découvrir le cours ${title}`}
                    className="group-hover:text-[#6B77F8] transition-colors flex items-center gap-1"
                  >
                    Découvrir <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CHIFFRES */}
      <section className="relative max-w-7xl mx-auto px-6 py-20">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-white/[0.07] border border-white/[0.07]">
          {stats.map(({ value, suffix, label }, index) => (
            <motion.div key={label} {...reveal(index * 0.07)} className="bg-[#0A0A12] p-8 sm:p-10">
              <p className="display-font text-5xl sm:text-6xl text-[#F4F2FF] leading-none mb-4">
                {value}<span className="text-[#6B77F8]">{suffix}</span>
              </p>
              <p className="text-[10px] uppercase tracking-[0.22em] text-slate-500">{label}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* FILIÈRES */}
      <section className="relative max-w-7xl mx-auto px-6 py-20 text-center">
        <motion.div {...reveal()}>
          <h2 className="display-font text-3xl sm:text-5xl text-[#F4F2FF] mb-4">Toutes les <span className="italic text-[#6B77F8]">disciplines.</span></h2>
          <p className="text-slate-500 max-w-xl mx-auto mb-12 font-light">Une collection aussi diverse que les curiosités qu’elle nourrit.</p>
        </motion.div>
        <div className="flex flex-wrap justify-center gap-x-8 gap-y-4 max-w-4xl mx-auto">
          {fields.map((field, index) => (
            <motion.span
              key={field}
              {...reveal(index * 0.035)}
              className="text-sm text-slate-400 hover:text-[#AAB3FF] transition-colors cursor-default flex items-center gap-3"
            >
              <span className="w-1 h-1 rounded-full bg-[#6B77F8]/60" />
              {field}
            </motion.span>
          ))}
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="relative max-w-7xl mx-auto px-6 pb-28 pt-10">
        <motion.div {...reveal()} className="relative overflow-hidden rounded-2xl border border-[#6B77F8]/25 px-8 py-20 text-center bg-gradient-to-b from-[#0C0D1C] via-[#080810] to-[#08080E]">
          <div aria-hidden className="absolute -top-32 left-1/2 -translate-x-1/2 w-[36rem] h-64 rounded-full bg-[#6B77F8]/10 blur-[90px]" />
          <div className="relative">
            <p className="eyebrow justify-center mb-7"><span className="w-8 h-px bg-[#9AA5FF]" /> La bibliothèque est ouverte</p>
            <h2 className="display-font text-4xl sm:text-6xl leading-tight text-[#F4F2FF] mb-6">
              Votre prochain cours<br /><span className="italic gradient-text">vous attend.</span>
            </h2>
            <p className="text-slate-400 max-w-lg mx-auto mb-10 font-light">
              Aucun compte, aucun mot de passe. La connaissance est déjà là.
            </p>
            <Link to="/courses" className="btn-primary !px-9 !py-4 !text-base">
              <BookOpen className="w-5 h-5" />
              Entrer dans la bibliothèque
              <ArrowUpRight className="w-5 h-5" />
            </Link>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
