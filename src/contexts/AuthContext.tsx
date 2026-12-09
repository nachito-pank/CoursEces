import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, Teacher } from '../lib/supabase';

interface AuthContextType {
  teacher: Teacher | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  isAdmin: boolean;
  navigate: (path: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** Colonnes publiques d'un enseignant : jamais de hash de mot de passe côté client. */
const TEACHER_COLUMNS = 'id, name, email, phone, created_at';

function sanitizeTeacher(teacher: Teacher): Teacher {
  return {
    id: teacher.id,
    name: teacher.name,
    email: teacher.email,
    phone: teacher.phone,
    created_at: teacher.created_at,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const storedTeacher = localStorage.getItem('teacher');
    const storedAdmin = localStorage.getItem('isAdmin');

    if (storedTeacher) {
      try {
        setTeacher(sanitizeTeacher(JSON.parse(storedTeacher) as Teacher));
      } catch {
        localStorage.removeItem('teacher');
      }
    }

    if (storedAdmin === 'true') {
      setIsAdmin(true);
    }

    setLoading(false);
  }, []);

  const hashPassword = async (password: string): Promise<string> => {
    const data = new TextEncoder().encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  };

  const startSession = (teacherData: Teacher) => {
    const safeTeacher = sanitizeTeacher(teacherData);
    setTeacher(safeTeacher);
    localStorage.setItem('teacher', JSON.stringify(safeTeacher));
  };

  const login = async (identifier: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const passwordHash = await hashPassword(password);

      // Méthode sécurisée : la vérification est faite par la base via une fonction
      // SECURITY DEFINER. Le hash n'est jamais exposé au navigateur.
      const { data: verified, error: rpcError } = await supabase.rpc('verify_teacher_password', {
        p_identifier: identifier.trim(),
        p_password_hash: passwordHash,
      });

      if (!rpcError) {
        const teachers = (verified ?? []) as Teacher[];
        if (teachers.length === 0) {
          return { success: false, error: 'Identifiants incorrects' };
        }
        startSession(teachers[0]);
        return { success: true };
      }

      // Compatibilité : tant que `supabase-security-fix.sql` n'a pas été appliqué,
      // on garde le connexion fonctionnelle avec l'ancien mécanisme.
      console.warn('[auth] verify_teacher_password indisponible, utilisation du mode legacy.', rpcError.message);
      const { data: teachers, error } = await supabase
        .from('teachers')
        .select(`${TEACHER_COLUMNS}, password_hash`)
        .or(`email.eq.${identifier},phone.eq.${identifier}`);

      if (error || !teachers || teachers.length === 0) {
        return { success: false, error: 'Identifiants incorrects' };
      }

      const found = teachers[0] as Teacher & { password_hash?: string };
      if (found.password_hash !== passwordHash) {
        return { success: false, error: 'Identifiants incorrects' };
      }

      startSession(found);
      return { success: true };
    } catch {
      return { success: false, error: 'Erreur de connexion' };
    }
  };

  const logout = () => {
    setTeacher(null);
    setIsAdmin(false);
    localStorage.removeItem('teacher');
    localStorage.removeItem('isAdmin');
  };

  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new CustomEvent('route-change', { detail: { path } }));
  };

  return (
    <AuthContext.Provider value={{ teacher, loading, login, logout, navigate, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

// Le hook vit ici pour garder le contexte et son usage au même endroit.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
