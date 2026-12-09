import { LogIn, LogOut, Settings, Menu, X } from 'lucide-react';
import { Link } from './Link';
import { useAuth } from '../contexts/AuthContext';
import { useState } from 'react';

interface NavbarProps {
  currentPath: string;
}

export function Navbar({ currentPath }: NavbarProps) {
  const { teacher, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const handleLogout = () => {
    closeMobileMenu();
    logout();
  };

  const desktopLinkClass = (path: string) =>
    `relative py-2 text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors duration-300 ${
      currentPath === path ? 'text-[#AAB3FF]' : 'text-slate-400 hover:text-[#E7E8F2]'
    }`;

  const mobileLinkClass = (path: string) =>
    `px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
      currentPath === path ? 'text-[#AAB3FF] bg-[#6B77F8]/10' : 'text-slate-300 hover:bg-white/5'
    }`;

  return (
    <nav className="glass-nav sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-[72px]">
          <Link
            to="/"
            onClick={closeMobileMenu}
            className="group flex items-center gap-3"
          >
            <img
              src="https://github.com/nachito-pank/cours-eces/blob/main/public/Logo/logo.jpg"
              alt="Logo"
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover"
            />
            <span className="display-font text-xl tracking-tight text-[#F4F2FF]">
              Cours<span className="italic text-[#AAB3FF]">ECES</span>
            </span>
          </Link>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-[#6B77F8] transition-colors"
            aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div className="hidden lg:flex items-center gap-8 xl:gap-10">
            <Link to="/" className={desktopLinkClass('/')}>
              Accueil
              {currentPath === '/' && <span className="absolute -bottom-1 left-0 w-full h-px bg-[#6B77F8]" />}
            </Link>
            <Link to="/courses" className={desktopLinkClass('/courses')}>
              Cours
              {currentPath === '/courses' && <span className="absolute -bottom-1 left-0 w-full h-px bg-[#6B77F8]" />}
            </Link>

            {teacher ? (
              <>
                <Link to="/teacher/dashboard" className={desktopLinkClass('/teacher/dashboard')}>
                  Mes cours
                  {currentPath === '/teacher/dashboard' && <span className="absolute -bottom-1 left-0 w-full h-px bg-[#6B77F8]" />}
                </Link>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400 hover:text-red-300 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Déconnexion
                </button>
              </>
            ) : (
              <Link
                to="/teacher/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#6B77F8]/50 text-[#AAB3FF] text-[11px] font-semibold uppercase tracking-[0.16em] hover:bg-[#6B77F8]/10 transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                Enseignant
              </Link>
            )}

            <Link
              to="/admin"
              className="text-slate-600 hover:text-[#6B77F8] transition-colors"
              title="Administration"
              aria-label="Administration"
            >
              <Settings className="w-[18px] h-[18px]" />
            </Link>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-white/10 animate-slide-down">
            <div className="flex flex-col space-y-1">
              <Link to="/" onClick={closeMobileMenu} className={mobileLinkClass('/')}>Accueil</Link>
              <Link to="/courses" onClick={closeMobileMenu} className={mobileLinkClass('/courses')}>Cours</Link>
              {teacher ? (
                <>
                  <Link to="/teacher/dashboard" onClick={closeMobileMenu} className={mobileLinkClass('/teacher/dashboard')}>
                    Mes cours
                  </Link>
                  <button onClick={handleLogout} className="text-left px-4 py-3 rounded-lg text-sm text-red-300 hover:bg-white/5">
                    Déconnexion
                  </button>
                </>
              ) : (
                <Link to="/teacher/login" onClick={closeMobileMenu} className={mobileLinkClass('/teacher/login')}>
                  Espace enseignant
                </Link>
              )}
              <Link to="/admin" onClick={closeMobileMenu} className={`${mobileLinkClass('/admin')} flex items-center gap-2`}>
                <Settings className="w-4 h-4" />
                Administration
              </Link>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
