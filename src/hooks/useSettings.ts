import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import type { UserSettings } from '@/types/chat';

const defaultSettings: Omit<UserSettings, 'id' | 'user_id' | 'created_at' | 'updated_at'> = {
  theme: 'dark',
  model: 'gpt-4o-mini',
  system_prompt: 'You are a helpful AI assistant.',
};

export function useSettings(userId: string | null) {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch user settings
  const fetchSettings = useCallback(async () => {
    if (!userId) return;
    
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      
      if (data) {
        setSettings(data);
      } else {
        // Create default settings if none exist
        const { data: newSettings, error: insertError } = await supabase
          .from('user_settings')
          .insert({
            user_id: userId,
            ...defaultSettings,
          })
          .select()
          .single();

        if (insertError) throw insertError;
        setSettings(newSettings);
      }
    } catch (error: any) {
      console.error('Error fetching settings:', error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  // Update settings
  const updateSettings = useCallback(async (updates: Partial<UserSettings>) => {
    if (!userId || !settings) return;

    try {
      const { data, error } = await supabase
        .from('user_settings')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;
      setSettings(data);
      return { success: true };
    } catch (error: any) {
      console.error('Error updating settings:', error);
      return { success: false, error: error.message };
    }
  }, [userId, settings]);

  // Apply theme to document
  useEffect(() => {
    if (settings?.theme) {
      const isDark = settings.theme === 'dark' || 
        (settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      
      document.documentElement.classList.toggle('dark', isDark);
    }
  }, [settings?.theme]);

  // Fetch settings on mount
  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  return {
    settings,
    isLoading,
    updateSettings,
    fetchSettings,
  };
}
