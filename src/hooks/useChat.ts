import { useCallback, useEffect, useRef } from 'react';
import { useChatStore } from '../store/chatStore';
import { useAppStore } from '../store/appStore';
import { useAgentConfigStore } from '../store/agentConfigStore';
import { supabase } from '../lib/supabase';
import { streamStudyResponse, generateChatTitle } from '../agents/studyAgent';
import type { ChatSession, Message } from '../types';
import type { ProcessedFile } from '../lib/fileProcessor';

export function useChat() {
  const user = useAppStore((s) => s.user);
  const {
    sessions,
    activeSessionId,
    messages,
    isStreaming,
    setSessions,
    setActiveSessionId,
    setMessages,
    addMessage,
    updateLastMessage,
    setIsStreaming,
  } = useChatStore();

  const abortRef = useRef(false);
  const materialRef = useRef<string | null>(null);
  const skipNextLoadRef = useRef(false);

  // Load sessions on mount
  useEffect(() => {
    if (!user) return;
    loadSessions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Load messages when active session changes
  useEffect(() => {
    if (!activeSessionId) {
      setMessages([]);
      return;
    }
    if (skipNextLoadRef.current) {
      skipNextLoadRef.current = false;
      return;
    }
    loadMessages(activeSessionId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSessionId]);

  const loadSessions = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('chat_sessions')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });

    if (data) setSessions(data as ChatSession[]);
  }, [user, setSessions]);

  const loadMessages = useCallback(
    async (sessionId: string) => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true });

      if (data) setMessages(data as Message[]);
    },
    [setMessages],
  );

  const createSession = useCallback(async (): Promise<string | null> => {
    if (!user) return null;

    const { data, error } = await supabase
      .from('chat_sessions')
      .insert({ user_id: user.id, title: 'New Chat' })
      .select()
      .single();

    if (error || !data) return null;

    const session = data as ChatSession;
    setSessions([session, ...sessions]);
    skipNextLoadRef.current = true;
    setActiveSessionId(session.id);
    return session.id;
  }, [user, sessions, setSessions, setActiveSessionId]);

  const saveMessage = useCallback(
    async (
      sessionId: string,
      role: 'user' | 'assistant',
      content: string,
      fileUrl?: string,
      fileType?: string,
    ): Promise<Message | null> => {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          session_id: sessionId,
          role,
          content,
          file_url: fileUrl ?? null,
          file_type: fileType ?? null,
        })
        .select()
        .single();

      if (error || !data) return null;
      return data as Message;
    },
    [],
  );

  const updateSessionTitle = useCallback(
    async (sessionId: string, title: string) => {
      await supabase
        .from('chat_sessions')
        .update({ title, updated_at: new Date().toISOString() })
        .eq('id', sessionId);

      setSessions(
        sessions.map((s) =>
          s.id === sessionId ? { ...s, title, updated_at: new Date().toISOString() } : s,
        ),
      );
    },
    [sessions, setSessions],
  );

  const uploadFile = useCallback(
    async (file: File): Promise<string | null> => {
      if (!user) return null;
      const path = `${user.id}/${Date.now()}_${file.name}`;
      const { error } = await supabase.storage.from('uploads').upload(path, file);
      if (error) return null;
      const { data } = supabase.storage.from('uploads').getPublicUrl(path);
      return data.publicUrl;
    },
    [user],
  );

  const setMaterial = useCallback((text: string | null) => {
    materialRef.current = text;
  }, []);

  const sendMessage = useCallback(
    async (
      content: string,
      processedFile?: ProcessedFile,
      rawFile?: File,
      /** Optional override: what to send to the API (differs from displayed content) */
      apiContentOverride?: string,
    ) => {
      if (isStreaming || !user) return;

      abortRef.current = false;
      let sessionId = activeSessionId;

      // Create session if needed
      if (!sessionId) {
        sessionId = await createSession();
        if (!sessionId) return;
      }

      // Upload file to Supabase storage if provided
      let fileUrl: string | undefined;
      let fileType: string | undefined;
      if (rawFile) {
        const url = await uploadFile(rawFile);
        if (url) {
          fileUrl = url;
          fileType = rawFile.type;
        }
      }

      // Build the display content (what the user sees in the chat)
      let displayContent = content;
      if (processedFile) {
        displayContent = `[Attached: ${processedFile.name}]\n\n${content}`;
      }

      // Add user message to UI immediately
      // For images: use base64 data URL as fallback when Supabase upload failed
      const localPreviewUrl =
        !fileUrl && processedFile?.base64Data && processedFile.type === 'image'
          ? `data:${processedFile.mimeType};base64,${processedFile.base64Data}`
          : null;
      const tempUserMsg: Message = {
        id: crypto.randomUUID(),
        session_id: sessionId,
        role: 'user',
        content: displayContent,
        file_url: fileUrl ?? localPreviewUrl ?? null,
        file_type: fileType ?? (localPreviewUrl ? processedFile!.mimeType : null),
        created_at: new Date().toISOString(),
      };
      addMessage(tempUserMsg);

      // Save user message to Supabase (always the display content)
      saveMessage(sessionId, 'user', displayContent, fileUrl, fileType);

      // Prepare assistant placeholder
      const tempAssistantMsg: Message = {
        id: crypto.randomUUID(),
        session_id: sessionId,
        role: 'assistant',
        content: '',
        file_url: null,
        file_type: null,
        created_at: new Date().toISOString(),
      };
      addMessage(tempAssistantMsg);
      setIsStreaming(true);

      // Build conversation history for the API
      const currentMessages = useChatStore.getState().messages;

      // Build API messages — handle image content for vision
      type TextBlock = { type: 'text'; text: string };
      type ImageBlock = {
        type: 'image';
        source: { type: 'base64'; media_type: string; data: string };
      };
      type ApiContent = string | (TextBlock | ImageBlock)[];

      const apiMessages: Array<{ role: 'user' | 'assistant'; content: ApiContent }> = [];

      for (const m of currentMessages) {
        if (m.id === tempAssistantMsg.id || m.content.length === 0) continue;
        apiMessages.push({ role: m.role, content: m.content });
      }

      // If we have a processed file with image data, enhance the last user message
      if (processedFile?.base64Data && processedFile.type === 'image') {
        const lastMsg = apiMessages[apiMessages.length - 1];
        if (lastMsg && lastMsg.role === 'user') {
          const blocks: (TextBlock | ImageBlock)[] = [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: processedFile.mimeType,
                data: processedFile.base64Data,
              },
            },
            { type: 'text', text: typeof lastMsg.content === 'string' ? lastMsg.content : content },
          ];
          lastMsg.content = blocks;
        }
      }

      // If we have extracted material text, prepend it as context
      const materialContext = materialRef.current ?? processedFile?.extractedText;
      if (materialContext && processedFile?.type !== 'image') {
        const lastMsg = apiMessages[apiMessages.length - 1];
        if (lastMsg && lastMsg.role === 'user' && typeof lastMsg.content === 'string') {
          lastMsg.content = `[Study Material from "${processedFile?.name ?? 'uploaded file'}"]\n\n${materialContext}\n\n---\n\n${lastMsg.content}`;
        }
      }

      // Apply API content override (e.g. quiz JSON format instruction) — replaces the last user message payload
      if (apiContentOverride) {
        const lastMsg = apiMessages[apiMessages.length - 1];
        if (lastMsg && lastMsg.role === 'user') {
          lastMsg.content = apiContentOverride;
        }
      }

      let fullResponse = '';
      const customStudyPrompt = useAgentConfigStore.getState().studyPrompt;

      await streamStudyResponse(apiMessages, {
        onToken: (token) => {
          if (abortRef.current) return;
          fullResponse += token;
          updateLastMessage(fullResponse);
        },
        onDone: async (text) => {
          setIsStreaming(false);
          if (sessionId) {
            await saveMessage(sessionId, 'assistant', text);
            await supabase
              .from('chat_sessions')
              .update({ updated_at: new Date().toISOString() })
              .eq('id', sessionId);
          }

          // Generate title on first message
          const msgCount = currentMessages.filter((m) => m.role === 'user').length;
          if (msgCount <= 1 && sessionId) {
            const title = await generateChatTitle(content);
            await updateSessionTitle(sessionId, title);
          }
        },
        onError: (error) => {
          setIsStreaming(false);
          updateLastMessage(`Error: ${error}`);
        },
      }, customStudyPrompt);
    },
    [
      isStreaming,
      user,
      activeSessionId,
      createSession,
      addMessage,
      saveMessage,
      uploadFile,
      updateLastMessage,
      setIsStreaming,
      updateSessionTitle,
    ],
  );

  /**
   * Like sendMessage but shows NO user bubble in the UI.
   * Used for background re-generations (e.g. "New Set" in flashcards).
   */
  const sendSilentMessage = useCallback(
    async (apiContent: string) => {
      if (isStreaming || !user) return;

      abortRef.current = false;
      let sessionId = activeSessionId;
      if (!sessionId) {
        sessionId = await createSession();
        if (!sessionId) return;
      }

      // Assistant placeholder — visible in UI so the streaming label shows
      const tempAssistantMsg: Message = {
        id: crypto.randomUUID(),
        session_id: sessionId,
        role: 'assistant',
        content: '',
        file_url: null,
        file_type: null,
        created_at: new Date().toISOString(),
      };
      addMessage(tempAssistantMsg);
      setIsStreaming(true);

      // Build history from current messages (no new user message added)
      const currentMessages = useChatStore.getState().messages;
      const apiMessages: Array<{ role: 'user' | 'assistant'; content: string }> = [];
      for (const m of currentMessages) {
        if (m.id === tempAssistantMsg.id || m.content.length === 0) continue;
        apiMessages.push({ role: m.role, content: m.content });
      }
      // Append the silent user turn so the model has context
      apiMessages.push({ role: 'user', content: apiContent });

      let fullResponse = '';
      const customStudyPrompt = useAgentConfigStore.getState().studyPrompt;
      await streamStudyResponse(apiMessages, {
        onToken: (token) => {
          if (abortRef.current) return;
          fullResponse += token;
          updateLastMessage(fullResponse);
        },
        onDone: async (text) => {
          setIsStreaming(false);
          if (sessionId) {
            await saveMessage(sessionId, 'assistant', text);
            await supabase
              .from('chat_sessions')
              .update({ updated_at: new Date().toISOString() })
              .eq('id', sessionId);
          }
        },
        onError: (error) => {
          setIsStreaming(false);
          updateLastMessage(`Error: ${error}`);
        },
      }, customStudyPrompt);
    },
    [isStreaming, user, activeSessionId, createSession, addMessage, saveMessage, updateLastMessage, setIsStreaming],
  );

  const stopStreaming = useCallback(() => {
    abortRef.current = true;
    setIsStreaming(false);
  }, [setIsStreaming]);

  return {
    sessions,
    activeSessionId,
    messages,
    isStreaming,
    sendMessage,
    sendSilentMessage,
    stopStreaming,
    setActiveSessionId,
    setMessages,
    setMaterial,
    loadSessions,
  };
}
