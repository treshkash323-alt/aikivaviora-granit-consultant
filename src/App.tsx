import { useState, useEffect, useRef, useCallback } from 'react';
import { Send, Loader2 } from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
const API_CHAT_URL = import.meta.env.VITE_API_CHAT_URL as string | undefined;

const GREETING_TEXT =
  'Здравствуйте. Я консультант компании «Гранит и Память». ' +
  'Помогу подобрать подходящий вариант памятника, ограды или благоустройства. ' +
  'Для начала задам несколько уточняющих вопросов.';

const MOCK_REPLY =
  'Спасибо. Это демонстрационный режим. После подключения API консультант будет задавать уточняющие вопросы и подбирать пакет по базе знаний.';

function chatEndpoint(): string | null {
  if (API_CHAT_URL?.startsWith('http')) return API_CHAT_URL;
  if (SUPABASE_URL?.startsWith('http') && SUPABASE_ANON_KEY?.length > 20) {
    return `${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/chat`;
  }
  return null;
}

function useMock(): boolean {
  return chatEndpoint() === null;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [bootNote, setBootNote] = useState<string | null>(null);
  const greetedRef = useRef(false);
  const messagesRef = useRef<Message[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const mock = useMock();

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const callChat = useCallback(
    async (payload: {
      messages: { role: string; content: string }[];
      userTurn: number;
    }) => {
      if (mock) {
        await new Promise(r => setTimeout(r, 600));
        return MOCK_REPLY;
      }

      const url = chatEndpoint()!;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (SUPABASE_ANON_KEY?.length > 20) {
        headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
        headers.Apikey = SUPABASE_ANON_KEY;
      }

      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return (data.content ?? data.message ?? '') as string;
    },
    [mock],
  );

  const sendMessage = useCallback(
    async (userText: string) => {
      const history = [
        ...messagesRef.current.map(m => ({ role: m.role, content: m.content })),
        { role: 'user', content: userText },
      ];
      const userTurn = history.filter(m => m.role === 'user').length;

      setMessages(prev => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'user',
          content: userText,
          timestamp: new Date(),
        },
      ]);
      setLoading(true);
      try {
        const text = await callChat({ messages: history, userTurn });
        setMessages(prev => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: text || 'Пустой ответ сервера.',
            timestamp: new Date(),
          },
        ]);
      } catch {
        setMessages(prev => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: 'assistant',
            content:
              'Не удалось получить ответ сервера. Проверьте подключение и попробуйте ещё раз.',
            timestamp: new Date(),
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [callChat],
  );

  useEffect(() => {
    if (greetedRef.current) return;
    greetedRef.current = true;

    if (mock) {
      setBootNote('Демо-режим: задайте VITE_SUPABASE_* или VITE_API_CHAT_URL при сборке.');
    }

    setMessages([
      {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: GREETING_TEXT,
        timestamp: new Date(),
      },
    ]);
  }, [mock]);

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      const text = input.trim();
      if (!text || loading) return;
      setInput('');
      await sendMessage(text);
      inputRef.current?.focus();
    },
    [input, loading, sendMessage],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit],
  );

  const formatTime = (date: Date) =>
    date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="flex flex-col h-screen bg-[#1E1E1E] text-[#F3F3F3] font-sans">
      <header className="flex-shrink-0 border-b border-[#B89B5E]/20 px-4 py-3">
        <h1 className="text-base font-semibold text-[#F3F3F3] leading-tight">Гранит и Память</h1>
        <p className="text-xs text-[#BEBEBE] mt-0.5">Памятники • Ограды • Благоустройство</p>
        <p className="text-[10px] text-[#B89B5E]/70 mt-1 tracking-wide">AIKIVAVIORA</p>
      </header>

      {bootNote && (
        <p className="text-xs text-[#B89B5E] px-4 py-2 bg-[#2A2A2A] border-b border-[#B89B5E]/15">
          {bootNote}
        </p>
      )}

      <main className="flex-1 overflow-y-auto px-4 py-6 space-y-4 min-h-0">
        {messages.map(msg => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 rounded-full bg-[#B89B5E]/90 flex-shrink-0 mr-2 mt-0.5 flex items-center justify-center text-[11px] font-bold text-[#1E1E1E]">
                Г
              </div>
            )}
            <div
              className={`max-w-[75%] flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                  msg.role === 'user'
                    ? 'bg-[#B89B5E] text-[#1E1E1E] rounded-br-sm'
                    : 'bg-[#2A2A2A] text-[#F3F3F3] rounded-bl-sm border border-[#B89B5E]/15'
                }`}
              >
                {msg.content}
              </div>
              <span className="text-[10px] text-[#BEBEBE] mt-1 px-1">
                {formatTime(msg.timestamp)}
              </span>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-[#B89B5E]/90 flex-shrink-0" />
            <div className="bg-[#2A2A2A] border border-[#B89B5E]/15 px-4 py-3 rounded-2xl rounded-bl-sm flex items-center gap-2">
              <Loader2 size={16} className="animate-spin text-[#BEBEBE]" />
              <span className="text-xs text-[#BEBEBE]">Консультант печатает…</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </main>

      <footer className="flex-shrink-0 border-t border-[#B89B5E]/20 px-4 py-3">
        <form onSubmit={handleSubmit} className="flex items-end gap-2 max-w-3xl mx-auto">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Введите сообщение..."
            rows={2}
            disabled={loading}
            aria-label="Сообщение консультанту"
            className="flex-1 resize-none bg-[#2A2A2A] border border-[#B89B5E]/25 rounded-xl px-4 py-2.5 text-sm text-[#F3F3F3] placeholder-[#BEBEBE] focus:outline-none focus:border-[#B89B5E]/60 disabled:opacity-40"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            aria-label="Отправить"
            className="w-10 h-10 rounded-xl bg-[#B89B5E] hover:bg-[#c9ad6f] disabled:opacity-40 flex items-center justify-center flex-shrink-0 text-[#1E1E1E]"
          >
            {loading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Send size={16} />
            )}
          </button>
        </form>
      </footer>
    </div>
  );
}
