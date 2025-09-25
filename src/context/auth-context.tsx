
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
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
  refetchUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const fetchUserProfile = useCallback(async (sessionUser: SupabaseUser | null) => {
    if (!sessionUser) {
      setUser(null);
      return null;
    }
    
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, name, role, avatar_url')
      .eq('id', sessionUser.id)
      .single();
    
    if (profile) {
      const fullUser: User = {
        ...sessionUser,
        id: profile.id,
        name: profile.name,
        role: profile.role,
        photoURL: profile.avatar_url,
        email: sessionUser.email,
      };
      setUser(fullUser);
      return fullUser;
    }
    return null;
  }, []);

  const refetchUser = useCallback(async () => {
    const { data: { user: sessionUser } } = await supabase.auth.getUser();
    await fetchUserProfile(sessionUser);
  }, [fetchUserProfile]);


  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setLoading(true);
        await fetchUserProfile(session?.user || null);
        setLoading(false);
      }
    );

    const checkInitialSession = async () => {
       const { data: { session } } = await supabase.auth.getSession();
       await fetchUserProfile(session?.user || null);
       setLoading(false);
    }
    checkInitialSession();

    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, [fetchUserProfile]);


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
    const { error } = await supabase.auth.signOut();
    setUser(null);
    setLoading(false);
    if (error) {
      console.error("Logout failed:", error);
    }
    router.push('/login');
  };

  const linkStudent = async (secretKey: string) => {
    if (!user || user.role !== 'parent') {
      throw new Error("Only parents can link students.");
    }
    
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
    const { data, error } = await supabase.rpc('create_student_key_if_not_exists', { p_student_id: user.id });

    if (error) {
       console.error('Error getting or creating secret key:', error);
       return null;
    }
    return data;
  };


  useEffect(() => {
    const isAuthRoute = pathname === '/login' || pathname === '/signup';
    const isProtectedRoute = pathname.startsWith('/student') || pathname.startsWith('/parent');

    if (!loading && !user && isProtectedRoute) {
      router.push('/login');
    }
     if (!loading && user && isAuthRoute) {
      router.push(user.role === 'student' ? '/student/dashboard' : '/parent/dashboard');
    }
  }, [user, loading, pathname, router]);

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, linkStudent, getStudentSecretKey, refetchUser }}>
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
