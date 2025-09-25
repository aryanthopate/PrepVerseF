"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase-client';
import type { User as SupabaseUser, Session } from '@supabase/supabase-js';

interface UserProfile {
  id: string;
  name: string | null;
  role: 'student' | 'parent';
  photoURL?: string | null;
  email?: string;
}

interface User extends SupabaseUser, UserProfile {}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ role: 'student' | 'parent' }>;
  signup: (email: string, password: string, firstName: string, lastName: string, role: 'student' | 'parent') => Promise<void>;
  logout: () => Promise<void>;
  linkStudent: (secretKey: string) => Promise<void>;
  getStudentSecretKey: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const fetchSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('id, name, role, email, avatar_url')
          .eq('id', session.user.id)
          .single();
        
        if (profile) {
          const fullUser: User = {
            ...session.user,
            id: profile.id,
            name: profile.name,
            role: profile.role,
            photoURL: profile.avatar_url,
            email: session.user.email,
          };
          setUser(fullUser);
        } else {
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    };

    fetchSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'SIGNED_IN' && session) {
           const fetchProfile = async () => {
             const { data: profile } = await supabase
              .from('profiles')
              .select('id, name, role, email, avatar_url')
              .eq('id', session.user.id)
              .single();
            if (profile) {
              const fullUser: User = {
                ...session.user,
                id: profile.id,
                name: profile.name,
                role: profile.role,
                photoURL: profile.avatar_url,
                email: session.user.email,
              };
              setUser(fullUser);
              router.push(profile.role === 'student' ? '/student/dashboard' : '/parent/dashboard');
            }
           };
           fetchProfile();
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
          router.push('/login');
        }
      }
    );

    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, [router]);


  const login = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (data.user) {
        const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single();
        if (profile) {
            return { role: profile.role as 'student' | 'parent' };
        }
    }
    throw new Error("User profile not found.");
  };

  const signup = async (email: string, password: string, firstName: string, lastName: string, role: 'student' | 'parent') => {
    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                full_name: `${firstName} ${lastName}`,
                role: role,
            }
        }
    });

    if (error) throw error;
  };

  const logout = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    setUser(null);
    router.push('/login');
    setLoading(false);
  };

  const linkStudent = async (secretKey: string) => {
    if (!user || user.role !== 'parent') {
      throw new Error("Only parents can link students.");
    }
    
    // The RPC function 'link_student_by_key' will handle the logic
    const { error } = await supabase.rpc('link_student_by_key', {
      p_parent_id: user.id,
      p_secret_key: secretKey
    });

    if (error) {
      console.error('Error linking student:', error);
      throw new Error(error.message || "Could not link student account.");
    }
  };

  const getStudentSecretKey = async (): Promise<string | null> => {
     if (!user || user.role !== 'student') {
      return null;
    }
    const { data, error } = await supabase
      .from('student_keys')
      .select('secret_key')
      .eq('id', user.id)
      .single();

    if (error || !data) {
      // If no key, maybe create one? For now, just return null.
      const { data: newKeyData, error: newKeyError } = await supabase.rpc('create_student_key_if_not_exists', { p_student_id: user.id });
      if (newKeyError) {
        console.error('Error creating secret key:', newKeyError);
        return null;
      }
      return newKeyData;
    }
    return data.secret_key;
  };


  useEffect(() => {
    if (!loading && !user && (pathname.startsWith('/student') || pathname.startsWith('/parent'))) {
      router.push('/login');
    }
  }, [user, loading, pathname, router]);

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, linkStudent, getStudentSecretKey }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

/*
-- Additional SQL functions needed for this context

-- Run this in your Supabase SQL editor

CREATE OR REPLACE FUNCTION public.create_student_key_if_not_exists(p_student_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_secret_key TEXT;
BEGIN
    SELECT secret_key INTO v_secret_key FROM student_keys WHERE id = p_student_id;

    IF v_secret_key IS NULL THEN
        v_secret_key := 'key_' || substr(md5(random()::text), 0, 16);
        INSERT INTO student_keys (id, secret_key) VALUES (p_student_id, v_secret_key);
    END IF;

    RETURN v_secret_key;
END;
$function$;


CREATE OR REPLACE FUNCTION public.link_student_by_key(p_parent_id uuid, p_secret_key text)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
DECLARE
    v_student_id UUID;
BEGIN
    SELECT id INTO v_student_id FROM student_keys WHERE secret_key = p_secret_key;

    IF v_student_id IS NULL THEN
        RAISE EXCEPTION 'Invalid or unknown student key.';
    END IF;

    IF EXISTS (SELECT 1 FROM student_parent_links WHERE student_id = v_student_id AND parent_id = p_parent_id) THEN
        RAISE EXCEPTION 'This student is already linked to your account.';
    END IF;

    INSERT INTO student_parent_links (student_id, parent_id)
    VALUES (v_student_id, p_parent_id);
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_linked_students(p_parent_id uuid)
 RETURNS TABLE(id uuid, name text)
 LANGUAGE plpgsql
AS $function$
BEGIN
    RETURN QUERY
    SELECT p.id, p.name
    FROM profiles p
    JOIN student_parent_links spl ON p.id = spl.student_id
    WHERE spl.parent_id = p_parent_id;
END;
$function$;


CREATE OR REPLACE FUNCTION public.setup_user_exam(p_user_id uuid, p_exam_name text, p_subjects text[], p_modules text[])
 RETURNS void
 LANGUAGE plpgsql
AS $function$
DECLARE
    v_subject_id INT;
    v_subject_name TEXT;
    v_module_name TEXT;
BEGIN
    -- Set exam name
    INSERT INTO user_exam_settings (id, exam_name)
    VALUES (p_user_id, p_exam_name);

    -- Add default modules
    FOREACH v_module_name IN ARRAY p_modules
    LOOP
        INSERT INTO modules (user_id, name) VALUES (p_user_id, v_module_name);
    END LOOP;

    -- Add subjects and get their IDs
    FOREACH v_subject_name IN ARRAY p_subjects
    LOOP
        INSERT INTO subjects (user_id, name)
        VALUES (p_user_id, v_subject_name)
        RETURNING id INTO v_subject_id;
        
        -- We could pre-populate chapters here if we had them
        -- For now, we leave chapters empty for the user to add
    END LOOP;
END;
$function$;

*/
