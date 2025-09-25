"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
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

  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        await fetchUserProfile(session.user);
      } else {
        setLoading(false);
      }
    };
    getSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (session) {
          await fetchUserProfile(session.user);
        } else {
          setUser(null);
          setLoading(false);
          router.push('/login');
        }
      }
    );

    return () => {
      authListener?.subscription.unsubscribe();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fetchUserProfile(supabaseUser: SupabaseUser) {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('id, name, role, email, avatar_url')
      .eq('id', supabaseUser.id)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116: row not found
        console.error('Error fetching profile:', error);
        setUser(null);
    } else if (profile) {
      setUser({
        ...supabaseUser,
        id: profile.id,
        name: profile.name,
        role: profile.role,
        photoURL: profile.avatar_url,
      });
    }
    setLoading(false);
  }

  const login = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (data.user) {
        const { data: profile } = await supabase
        .from('profiles')
        .select('role, name')
        .eq('id', data.user.id)
        .single();
        if (profile) {
            return { role: profile.role as 'student' | 'parent' };
        }
    }
    throw new Error("User data not found.");
  };

  const signup = async (email: string, password: string, firstName: string, lastName: string, role: 'student' | 'parent') => {
    const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
    });
    if (authError) throw authError;
    if (!authData.user) throw new Error("Sign up failed, no user returned");

    const name = `${firstName} ${lastName}`;
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: authData.user.id,
        name,
        role,
        email,
      });

    if (profileError) {
        console.error('Error creating profile:', profileError);
        // Supabase does not automatically delete the user on profile insert failure.
        // You might want to handle this more gracefully in production.
        // For now, we throw the error to the UI.
        throw profileError;
    }

    if (role === 'student') {
        // Generate a more secure and random key
        const secret_key = `sk_${crypto.randomUUID()}`;
        const { error: keyError } = await supabase
            .from('student_keys')
            .insert({ id: authData.user.id, secret_key });
        if (keyError) {
            console.error('Error creating student key:', keyError);
            throw keyError;
        }
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    router.push('/login');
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
        throw new Error("This student is already linked to your account.");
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


  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, linkStudent, getStudentSecretKey }}>
      {!loading && children}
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
