import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { User } from '@/types/chat';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  error: string | null;
}

export function useAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isLoading: true,
    error: null,
  });

  // Check current session on mount
  useEffect(() => {
    const checkSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;
        
        if (session?.user) {
          setAuthState({
            user: {
              id: session.user.id,
              email: session.user.email || '',
              user_metadata: session.user.user_metadata,
            },
            isLoading: false,
            error: null,
          });
        } else {
          setAuthState({ user: null, isLoading: false, error: null });
        }
      } catch (error: any) {
        setAuthState({ user: null, isLoading: false, error: error.message });
      }
    };

    checkSession();

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          setAuthState({
            user: {
              id: session.user.id,
              email: session.user.email || '',
              user_metadata: session.user.user_metadata,
            },
            isLoading: false,
            error: null,
          });
        } else {
          setAuthState({ user: null, isLoading: false, error: null });
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Sign up with email/password
  const signUp = useCallback(async (email: string, password: string, fullName?: string) => {
    setAuthState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
        },
      });
      
      if (error) throw error;
      
      if (data.user) {
        // Create default user settings
        await supabase.from('user_settings').insert({
          user_id: data.user.id,
          theme: 'dark',
          model: 'gpt-4o-mini',
          system_prompt: 'You are a helpful AI assistant.',
        });
      }
      
      return { success: true, data };
    } catch (error: any) {
      setAuthState(prev => ({ ...prev, isLoading: false, error: error.message }));
      return { success: false, error: error.message };
    }
  }, []);

  // Sign in with email/password
  const signIn = useCallback(async (email: string, password: string) => {
    setAuthState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) throw error;
      return { success: true, data };
    } catch (error: any) {
      setAuthState(prev => ({ ...prev, isLoading: false, error: error.message }));
      return { success: false, error: error.message };
    }
  }, []);

  // Sign in with OAuth (Google/GitHub)
  const signInWithOAuth = useCallback(async (provider: 'google' | 'github') => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: window.location.origin,
        },
      });
      
      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      setAuthState(prev => ({ ...prev, error: error.message }));
      return { success: false, error: error.message };
    }
  }, []);

  // Sign out
  const signOut = useCallback(async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setAuthState({ user: null, isLoading: false, error: null });
      return { success: true };
    } catch (error: any) {
      setAuthState(prev => ({ ...prev, error: error.message }));
      return { success: false, error: error.message };
    }
  }, []);

  // Reset password
  const resetPassword = useCallback(async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      
      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }, []);

  return {
    ...authState,
    signUp,
    signIn,
    signInWithOAuth,
    signOut,
    resetPassword,
  };
}
