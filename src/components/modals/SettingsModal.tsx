import React, { useState, useEffect } from 'react';
import type { UserSettings } from '@/types/chat';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserSettings | null;
  onUpdateSettings: (updates: Partial<UserSettings>) => Promise<{ success: boolean; error?: string }>;
}

const models = [
  { id: 'gpt-4o-mini', name: 'GPT-4o Mini', description: 'Fast and efficient for most tasks', badge: 'Recommended' },
  { id: 'gpt-4o', name: 'GPT-4o', description: 'Most capable model for complex tasks', badge: 'Premium' },
  { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', description: 'Powerful with large context window', badge: null },
];

const themes = [
  { id: 'dark', name: 'Dark', description: 'Easy on the eyes' },
  { id: 'light', name: 'Light', description: 'Classic bright theme' },
  { id: 'system', name: 'System', description: 'Match your device' },
];

export default function SettingsModal({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'general' | 'model' | 'prompt'>('general');
  const [localSettings, setLocalSettings] = useState<Partial<UserSettings>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    if (settings) {
      setLocalSettings({
        theme: settings.theme,
        model: settings.model,
        system_prompt: settings.system_prompt,
      });
    }
  }, [settings]);

  const handleSave = async () => {
    setIsSaving(true);
    setSaveMessage('');
    
    const result = await onUpdateSettings(localSettings);
    
    if (result.success) {
      setSaveMessage('Settings saved successfully!');
      setTimeout(() => setSaveMessage(''), 2000);
    } else {
      setSaveMessage(result.error || 'Failed to save settings');
    }
    
    setIsSaving(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-2xl bg-gray-950 rounded-2xl shadow-2xl border border-gray-800 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
          <h2 className="text-xl font-semibold text-white">Settings</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white transition-colors rounded-xl hover:bg-gray-800"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex h-[480px]">
          {/* Sidebar */}
          <div className="w-48 border-r border-gray-800 p-4">
            <nav className="space-y-1">
              {[
                { id: 'general', label: 'General', icon: (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                )},
                { id: 'model', label: 'AI Model', icon: (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                )},
                { id: 'prompt', label: 'System Prompt', icon: (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                )},
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl transition-all flex items-center gap-2.5 ${
                    activeTab === tab.id
                      ? 'bg-gray-800 text-white'
                      : 'text-gray-400 hover:text-white hover:bg-gray-900'
                  }`}
                >
                  {tab.icon}
                  <span className="text-sm">{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Content */}
          <div className="flex-1 p-6 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-800">
            {/* General Tab */}
            {activeTab === 'general' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-medium text-white mb-4">Appearance</h3>
                  <div className="grid grid-cols-3 gap-3">
                    {themes.map(theme => (
                      <button
                        key={theme.id}
                        onClick={() => setLocalSettings(prev => ({ ...prev, theme: theme.id as any }))}
                        className={`p-4 rounded-xl border-2 transition-all text-left ${
                          localSettings.theme === theme.id
                            ? 'border-emerald-500 bg-emerald-500/10'
                            : 'border-gray-800 hover:border-gray-700 bg-gray-900/50'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-lg mb-3 flex items-center justify-center ${
                          theme.id === 'dark' ? 'bg-gray-800' : theme.id === 'light' ? 'bg-white' : 'bg-gradient-to-br from-gray-800 to-white'
                        }`}>
                          {theme.id === 'dark' && (
                            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                            </svg>
                          )}
                          {theme.id === 'light' && (
                            <svg className="w-4 h-4 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                            </svg>
                          )}
                          {theme.id === 'system' && (
                            <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                          )}
                        </div>
                        <div className="text-sm font-medium text-white">{theme.name}</div>
                        <div className="text-xs text-gray-500 mt-0.5">{theme.description}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-medium text-white mb-4">Data & Privacy</h3>
                  <div className="space-y-3">
                    <button className="w-full text-left px-4 py-3.5 bg-gray-900 rounded-xl hover:bg-gray-800 transition-colors border border-gray-800 group">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-white">Export All Data</div>
                          <div className="text-sm text-gray-500">Download all your conversations as JSON</div>
                        </div>
                        <svg className="w-5 h-5 text-gray-600 group-hover:text-gray-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                      </div>
                    </button>
                    <button className="w-full text-left px-4 py-3.5 bg-red-500/5 border border-red-500/20 rounded-xl hover:bg-red-500/10 transition-colors group">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-red-400">Delete All Conversations</div>
                          <div className="text-sm text-red-400/60">This action cannot be undone</div>
                        </div>
                        <svg className="w-5 h-5 text-red-500/50 group-hover:text-red-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Model Tab */}
            {activeTab === 'model' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-medium text-white mb-2">AI Model</h3>
                  <p className="text-sm text-gray-500 mb-4">Choose the AI model that best fits your needs</p>
                  <div className="space-y-3">
                    {models.map(model => (
                      <button
                        key={model.id}
                        onClick={() => setLocalSettings(prev => ({ ...prev, model: model.id }))}
                        className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                          localSettings.model === model.id
                            ? 'border-emerald-500 bg-emerald-500/10'
                            : 'border-gray-800 hover:border-gray-700 bg-gray-900/50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                              localSettings.model === model.id ? 'bg-emerald-500/20' : 'bg-gray-800'
                            }`}>
                              <svg className={`w-5 h-5 ${localSettings.model === model.id ? 'text-emerald-400' : 'text-gray-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                              </svg>
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-white">{model.name}</span>
                                {model.badge && (
                                  <span className={`px-2 py-0.5 text-xs rounded-full ${
                                    model.badge === 'Recommended' 
                                      ? 'bg-emerald-500/20 text-emerald-400' 
                                      : 'bg-purple-500/20 text-purple-400'
                                  }`}>
                                    {model.badge}
                                  </span>
                                )}
                              </div>
                              <div className="text-sm text-gray-500">{model.description}</div>
                            </div>
                          </div>
                          {localSettings.model === model.id && (
                            <svg className="w-5 h-5 text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* System Prompt Tab */}
            {activeTab === 'prompt' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-medium text-white mb-2">Custom System Prompt</h3>
                  <p className="text-sm text-gray-500 mb-4">
                    Customize how the AI behaves in all your conversations. This prompt will be sent at the start of every chat.
                  </p>
                  <textarea
                    value={localSettings.system_prompt || ''}
                    onChange={e => setLocalSettings(prev => ({ ...prev, system_prompt: e.target.value }))}
                    rows={8}
                    className="w-full px-4 py-3 bg-gray-900 border border-gray-800 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 transition-all resize-none scrollbar-thin scrollbar-thumb-gray-800"
                    placeholder="You are a helpful AI assistant..."
                  />
                  <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                    <span>{(localSettings.system_prompt || '').length} characters</span>
                    <span>Recommended: 50-500 characters</span>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-gray-300 mb-3">Quick Templates</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: 'Helpful Assistant', prompt: 'You are a helpful AI assistant. You provide clear, accurate, and thoughtful responses. Be concise but thorough.' },
                      { label: 'Code Expert', prompt: 'You are an expert programmer. Always provide well-documented code with explanations. Use best practices and modern patterns.' },
                      { label: 'Creative Writer', prompt: 'You are a creative writing assistant. Help with storytelling, poetry, and creative content with vivid imagination and engaging prose.' },
                      { label: 'Concise Mode', prompt: 'You are a concise assistant. Keep responses brief and to the point. Use bullet points when appropriate. Avoid unnecessary elaboration.' },
                    ].map(template => (
                      <button
                        key={template.label}
                        onClick={() => setLocalSettings(prev => ({ ...prev, system_prompt: template.prompt }))}
                        className="px-3 py-2.5 text-sm bg-gray-900 text-gray-300 rounded-xl hover:bg-gray-800 transition-colors text-left border border-gray-800 hover:border-gray-700"
                      >
                        {template.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-800 bg-gray-900/50">
          <div className="text-sm">
            {saveMessage && (
              <span className={`flex items-center gap-2 ${saveMessage.includes('success') ? 'text-emerald-400' : 'text-red-400'}`}>
                {saveMessage.includes('success') ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
                {saveMessage}
              </span>
            )}
          </div>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-5 py-2 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 transition-colors disabled:opacity-50 font-medium"
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
