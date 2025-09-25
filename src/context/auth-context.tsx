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

    const { data: studentKeyData, error: keyError } = await supabase
      .from('student_keys')
      .select('id')
      .eq('secret_key', secretKey)
      .single();

    if (keyError || !studentKeyData) {
      console.error('Error finding student key:', keyError);
      throw new Error("Invalid or unknown student key.");
    }
    
    const student_id = studentKeyData.id;

    const { error: linkError } = await supabase
      .from('student_parent_links')
      .insert({ student_id, parent_id: user.id });

    if (linkError) {
       if (linkError.code === '23505') { // unique constraint violation
        throw new Error("This student is a'ready linked to your account.");
      }
      console.error('Error linking student:', linkError);
      throw new Error("Could not link student account.");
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
      console.error('Error fetching secret key:', error);
      return null;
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
      {loading ? null : children}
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
