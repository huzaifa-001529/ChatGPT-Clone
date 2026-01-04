import { useState, useCallback, useRef } from 'react';
import { supabase, OPENAI_API_KEY, OPENAI_API_URL } from '@/lib/supabase';
import type { Message, Conversation, ChatState, FileAttachment } from '@/types/chat';

const initialState: ChatState = {
  conversations: [],
  currentConversation: null,
  messages: [],
  isLoading: false,
  isStreaming: false,
  error: null,
};

export function useChat(userId: string | null) {
  const [state, setState] = useState<ChatState>(initialState);
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamingMessageRef = useRef<string>('');

  // Fetch all conversations for user
  const fetchConversations = useCallback(async () => {
    if (!userId) return;
    
    setState(prev => ({ ...prev, isLoading: true }));
    try {
      const { data, error } = await supabase
        .from('conversations')
        .select('*')
        .eq('user_id', userId)
        .eq('is_deleted', false)
        .order('updated_at', { ascending: false });

      if (error) throw error;
      setState(prev => ({ ...prev, conversations: data || [], isLoading: false }));
    } catch (error: any) {
      setState(prev => ({ ...prev, error: error.message, isLoading: false }));
    }
  }, [userId]);

  // Fetch messages for a conversation
  const fetchMessages = useCallback(async (conversationId: string) => {
    setState(prev => ({ ...prev, isLoading: true }));
    try {
      // Fetch messages
      const { data: messagesData, error: messagesError } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (messagesError) throw messagesError;

      // Fetch attachments for these messages
      const { data: attachmentsData, error: attachmentsError } = await supabase
        .from('message_attachments')
        .select('*')
        .eq('conversation_id', conversationId);

      if (attachmentsError) throw attachmentsError;

      // Map attachments to messages
      const messagesWithAttachments = (messagesData || []).map(msg => {
        const msgAttachments = (attachmentsData || [])
          .filter(att => att.message_id === msg.id)
          .map(att => ({
            id: att.id,
            file_name: att.file_name,
            file_type: att.file_type,
            file_size: att.file_size,
            file_url: att.file_url,
            storage_path: att.storage_path,
            extracted_text: att.extracted_text,
            type: att.file_type.startsWith('image/') ? 'image' as const :
                  att.file_type === 'application/pdf' ? 'pdf' as const : 'text' as const,
          }));

        return {
          ...msg,
          attachments: msgAttachments.length > 0 ? msgAttachments : undefined,
        };
      });

      setState(prev => ({ ...prev, messages: messagesWithAttachments, isLoading: false }));
    } catch (error: any) {
      setState(prev => ({ ...prev, error: error.message, isLoading: false }));
    }
  }, []);

  // Select a conversation
  const selectConversation = useCallback(async (conversation: Conversation) => {
    setState(prev => ({ ...prev, currentConversation: conversation }));
    await fetchMessages(conversation.id);
  }, [fetchMessages]);

  // Create a new conversation
  const createConversation = useCallback(async (title: string = 'New Chat') => {
    if (!userId) return null;

    try {
      const { data, error } = await supabase
        .from('conversations')
        .insert({
          user_id: userId,
          title,
        })
        .select()
        .single();

      if (error) throw error;
      
      setState(prev => ({
        ...prev,
        conversations: [data, ...prev.conversations],
        currentConversation: data,
        messages: [],
      }));
      
      return data;
    } catch (error: any) {
      setState(prev => ({ ...prev, error: error.message }));
      return null;
    }
  }, [userId]);

  // Rename a conversation
  const renameConversation = useCallback(async (conversationId: string, newTitle: string) => {
    try {
      const { error } = await supabase
        .from('conversations')
        .update({ title: newTitle, updated_at: new Date().toISOString() })
        .eq('id', conversationId);

      if (error) throw error;
      
      setState(prev => ({
        ...prev,
        conversations: prev.conversations.map(c =>
          c.id === conversationId ? { ...c, title: newTitle } : c
        ),
        currentConversation: prev.currentConversation?.id === conversationId
          ? { ...prev.currentConversation, title: newTitle }
          : prev.currentConversation,
      }));
    } catch (error: any) {
      setState(prev => ({ ...prev, error: error.message }));
    }
  }, []);

  // Delete a conversation (soft delete)
  const deleteConversation = useCallback(async (conversationId: string) => {
    try {
      const { error } = await supabase
        .from('conversations')
        .update({ is_deleted: true })
        .eq('id', conversationId);

      if (error) throw error;
      
      setState(prev => ({
        ...prev,
        conversations: prev.conversations.filter(c => c.id !== conversationId),
        currentConversation: prev.currentConversation?.id === conversationId
          ? null
          : prev.currentConversation,
        messages: prev.currentConversation?.id === conversationId ? [] : prev.messages,
      }));
    } catch (error: any) {
      setState(prev => ({ ...prev, error: error.message }));
    }
  }, []);

  // Generate title from first message
  const generateTitle = (content: string): string => {
    const cleaned = content.replace(/\n/g, ' ').trim();
    if (cleaned.length <= 40) return cleaned;
    return cleaned.substring(0, 40) + '...';
  };

  // Send a message and get AI response
  const sendMessage = useCallback(async (content: string, attachments?: FileAttachment[], systemPrompt?: string) => {
    if (!content.trim() && (!attachments || attachments.length === 0)) return;

    let conversation = state.currentConversation;
    
    // Create new conversation if none selected and user is logged in
    if (!conversation && userId) {
      const title = content.trim() ? generateTitle(content) : 'File conversation';
      conversation = await createConversation(title);
      if (!conversation) return;
    }

    // Add user message to state immediately
    const userMessage: Message = {
      id: crypto.randomUUID(),
      conversation_id: conversation?.id || 'temp',
      role: 'user',
      content: content.trim() || (attachments ? `[Attached ${attachments.length} file(s)]` : ''),
      created_at: new Date().toISOString(),
      attachments,
    };

    setState(prev => ({
      ...prev,
      messages: [...prev.messages, userMessage],
      isStreaming: true,
      error: null,
    }));

    // Save user message to database if logged in
    let savedMessageId: string | null = null;
    if (conversation && userId) {
      const { data: savedMessage, error: msgError } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversation.id,
          role: 'user',
          content: content.trim() || `[Attached ${attachments?.length || 0} file(s)]`,
        })
        .select()
        .single();

      if (!msgError && savedMessage) {
        savedMessageId = savedMessage.id;

        // Save attachments to database
        if (attachments && attachments.length > 0) {
          const attachmentRecords = attachments.map(att => ({
            message_id: savedMessage.id,
            conversation_id: conversation!.id,
            user_id: userId,
            file_name: att.file_name,
            file_type: att.file_type,
            file_size: att.file_size,
            file_url: att.file_url,
            storage_path: att.storage_path,
            extracted_text: att.extracted_text,
          }));

          await supabase.from('message_attachments').insert(attachmentRecords);
        }
      }
    }

    // Prepare messages for API (last 20 messages for context)
    const contextMessages = [...state.messages, userMessage]
      .slice(-20)
      .map(m => ({ role: m.role, content: m.content }));

    // Prepare attachments for API
    const apiAttachments = attachments?.map(att => ({
      type: att.type,
      url: att.file_url,
      name: att.file_name,
      extractedText: att.extracted_text,
    }));

    // Create placeholder for assistant message
    const assistantMessageId = crypto.randomUUID();
    const assistantMessage: Message = {
      id: assistantMessageId,
      conversation_id: conversation?.id || 'temp',
      role: 'assistant',
      content: '',
      created_at: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      messages: [...prev.messages, assistantMessage],
    }));

    // Stream response from OpenAI API
    try {
      abortControllerRef.current = new AbortController();
      streamingMessageRef.current = '';

      const response = await fetch(OPENAI_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            ...(systemPrompt ? [{ role: 'system' as const, content: systemPrompt }] : []),
            ...contextMessages,
          ],
          stream: true,
          temperature: 0.7,
          max_tokens: 2000,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `HTTP error: ${response.status}`);
      }

      // Handle streaming response
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      const decoder = new TextDecoder();
      let buffer = '';
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value);
        const lines = buffer.split('\n');
        
        // Keep the last incomplete line in buffer
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;

            try {
              const parsed = JSON.parse(data);
              if (parsed.choices?.[0]?.delta?.content) {
                streamingMessageRef.current += parsed.choices[0].delta.content;
                
                setState(prev => ({
                  ...prev,
                  messages: prev.messages.map(m =>
                    m.id === assistantMessageId
                      ? { ...m, content: streamingMessageRef.current }
                      : m
                  ),
                }));
              }
            } catch (e) {
              // Skip malformed JSON
            }
          }
        }
      }

      // Save assistant message to database if logged in
      if (streamingMessageRef.current && conversation && userId) {
        await supabase.from('messages').insert({
          conversation_id: conversation.id,
          role: 'assistant',
          content: streamingMessageRef.current,
        });

        // Update conversation timestamp
        await supabase
          .from('conversations')
          .update({ updated_at: new Date().toISOString() })
          .eq('id', conversation.id);
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        // User stopped generation - keep partial response
      } else {
        setState(prev => ({
          ...prev,
          error: error.message || 'Failed to get response',
          messages: prev.messages.filter(m => m.id !== assistantMessageId),
        }));
      }
    } finally {
      setState(prev => ({ ...prev, isStreaming: false }));
      abortControllerRef.current = null;
    }
  }, [state.currentConversation, state.messages, createConversation, userId]);

  // Stop streaming
  const stopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setState(prev => ({ ...prev, isStreaming: false }));
    }
  }, []);

  // Clear current conversation
  const clearCurrentConversation = useCallback(() => {
    setState(prev => ({
      ...prev,
      currentConversation: null,
      messages: [],
    }));
  }, []);

  // Export conversation as JSON or Markdown
  const exportConversation = useCallback((format: 'json' | 'markdown' = 'json') => {
    if (!state.currentConversation || state.messages.length === 0) return;

    let content: string;
    let filename: string;
    let mimeType: string;

    if (format === 'markdown') {
      content = `# ${state.currentConversation.title}\n\n`;
      content += state.messages
        .filter(m => m.role !== 'system')
        .map(m => {
          let msgContent = `## ${m.role === 'user' ? 'You' : 'Assistant'}\n\n${m.content}\n`;
          if (m.attachments && m.attachments.length > 0) {
            msgContent += '\n**Attachments:**\n';
            m.attachments.forEach(att => {
              if (att.type === 'image') {
                msgContent += `![${att.file_name}](${att.file_url})\n`;
              } else {
                msgContent += `- [${att.file_name}](${att.file_url})\n`;
              }
            });
          }
          return msgContent;
        })
        .join('\n---\n\n');
      filename = `${state.currentConversation.title.replace(/[^a-z0-9]/gi, '_')}.md`;
      mimeType = 'text/markdown';
    } else {
      content = JSON.stringify({
        conversation: state.currentConversation,
        messages: state.messages,
        exportedAt: new Date().toISOString(),
      }, null, 2);
      filename = `${state.currentConversation.title.replace(/[^a-z0-9]/gi, '_')}.json`;
      mimeType = 'application/json';
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }, [state.currentConversation, state.messages]);

  return {
    ...state,
    fetchConversations,
    fetchMessages,
    selectConversation,
    createConversation,
    renameConversation,
    deleteConversation,
    sendMessage,
    stopStreaming,
    clearCurrentConversation,
    exportConversation,
  };
}
