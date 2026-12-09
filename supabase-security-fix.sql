-- ============================================================================
-- CoursECES - Renforcement de la sécurité (à exécuter dans le SQL Editor Supabase)
-- ============================================================================
-- 1. Le hash du mot de passe n'est plus lisible directement via l'API REST.
-- 2. La connexion enseignant est vérifiée côté base (fonction SECURITY DEFINER).
-- 3. La clé admin est vérifiée côté base, sans être stockée en clair dans le front.
--
-- Ces fonctions sont appelées automatiquement par l'application. Tant que ce
-- script n'est pas appliqué, l'application utilise un mode de compatibilité.
-- ============================================================================

-- 1) Empêcher la lecture de la colonne sensible via PostgREST.
REVOKE SELECT (password_hash) ON public.teachers FROM anon, authenticated;

-- 2) Vérification du mot de passe enseignant côté serveur.
CREATE OR REPLACE FUNCTION public.verify_teacher_password(
  p_identifier text,
  p_password_hash text
)
RETURNS TABLE (
  id uuid,
  name text,
  email text,
  phone text,
  created_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT t.id, t.name, t.email, t.phone, t.created_at
  FROM public.teachers AS t
  WHERE (t.email = p_identifier OR t.phone = p_identifier)
    AND t.password_hash = p_password_hash
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.verify_teacher_password(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_teacher_password(text, text) TO anon, authenticated;

-- 3) Vérification de la clé admin (sha256 de "admin2025").
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION public.verify_admin_key(p_key text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  RETURN encode(digest(p_key, 'sha256'), 'hex') =
    '0e89f223e226ae63268cf39152ab75722e811b89d29efb22a852f1667bd22ae0';
END;
$$;

REVOKE ALL ON FUNCTION public.verify_admin_key(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_admin_key(text) TO anon, authenticated;
