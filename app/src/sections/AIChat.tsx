import { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Send, Bot, User, Sparkles, Loader2 } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import ReactMarkdown from 'react-markdown';

gsap.registerPlugin(ScrollTrigger);

interface Message {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  createdAt: Date;
}

const suggestionChips = [
  'Do I have enough React experience?',
  'What skills am I missing?',
  'Compare top 3 matches',
  'Salary expectations?',
];

// ── Typing Indicator ──
function TypingIndicator() {
  return (
    <div className="flex items-end gap-2 mb-4">
      <div className="w-8 h-8 rounded-full bg-[#D4A853]/20 flex items-center justify-center flex-shrink-0">
        <Bot className="w-4 h-4 text-[#D4A853]" />
      </div>
      <div className="bg-[#242B35] rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1">
        <span className="w-2 h-2 rounded-full bg-[#D4A853] typing-dot" />
        <span className="w-2 h-2 rounded-full bg-[#D4A853] typing-dot" />
        <span className="w-2 h-2 rounded-full bg-[#D4A853] typing-dot" />
      </div>
    </div>
  );
}

// ── Message Bubble ──
function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex items-end gap-2 mb-4 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
        isUser ? 'bg-[#D4A853]' : 'bg-[#D4A853]/20'
      }`}>
        {isUser ? (
          <User className="w-4 h-4 text-[#0F1419]" />
        ) : (
          <Bot className="w-4 h-4 text-[#D4A853]" />
        )}
      </div>
      <div
        className={`max-w-[80%] px-4 py-3 text-sm leading-relaxed overflow-hidden ${
          isUser
            ? 'bg-[#D4A853] text-[#0F1419] rounded-2xl rounded-br-sm'
            : 'bg-[#242B35] text-[#F0F0F0] rounded-2xl rounded-bl-sm markdown-body'
        }`}
      >
        <div className="prose prose-invert prose-sm max-w-none prose-p:leading-relaxed prose-pre:bg-[#0F1419] prose-pre:border prose-pre:border-[#2D333B] prose-a:text-[#D4A853]">
          <ReactMarkdown>{message.content}</ReactMarkdown>
        </div>
        <span className={`text-[10px] font-mono-data mt-1 block ${isUser ? 'text-[#0F1419]/60' : 'text-[#8B949E]'}`}>
          {message.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );
}

// ── Main Chat Section ──
export default function AIChat() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 0,
      role: 'assistant',
      content: 'Hello! I\'m your Career AI assistant. I can analyze your resume against job listings, identify skill gaps, compare opportunities, and help optimize your applications. What would you like to know?',
      createdAt: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<number | undefined>();
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatWindowRef = useRef<HTMLDivElement>(null);

  const { data: jobData } = useQuery({
    queryKey: ['chat-jobs'],
    queryFn: () => api.jobs.list({ limit: 20 }),
  });

  const handleApiSend = async (msgContent: string) => {
    try {
      const data = await api.chat.send(msgContent, selectedJobId);
      setMessages((prev) => [
        ...prev,
        {
          id: prev.length + 1,
          role: 'assistant',
          content: data.message,
          createdAt: new Date(),
        },
      ]);
    } catch (error) {
      console.error(error);
    } finally {
      setIsTyping(false);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    let ctx = gsap.context(() => {
      gsap.fromTo(
        chatWindowRef.current,
        { opacity: 0, scale: 0.95 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: chatWindowRef.current,
            start: 'top 80%',
          },
        }
      );
    });
    return () => ctx.revert();
  }, []);

  const handleSend = () => {
    if (!input.trim() || isTyping) return;

    const userMsg: Message = {
      id: messages.length,
      role: 'user',
      content: input.trim(),
      createdAt: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    handleApiSend(userMsg.content);
  };

  const handleSuggestion = (text: string) => {
    const userMsg: Message = {
      id: messages.length,
      role: 'user',
      content: text,
      createdAt: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    handleApiSend(text);
  };

  return (
    <section id="chat" className="relative bg-[#0F1419] py-20 lg:py-28 border-t border-[#2D333B] mesh-gradient">
      <div className="max-w-[800px] mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#D4A853]/10 border border-[#D4A853]/30 rounded-full mb-4">
            <Sparkles className="w-3.5 h-3.5 text-[#D4A853]" />
            <span className="text-xs font-medium text-[#D4A853] uppercase tracking-wider">
              RAG-Powered Assistant
            </span>
          </div>
          <h2 className="text-3xl lg:text-[32px] font-bold text-[#F0F0F0] mb-3">
            Ask Career AI
          </h2>
          <p className="text-base text-[#8B949E]">
            Chat with your resume and job descriptions using RAG technology
          </p>
        </div>

        {/* Chat Window */}
        <div
          ref={chatWindowRef}
          className="bg-[#1A1F26] border border-[#2D333B] rounded-2xl overflow-hidden opacity-0"
        >
          {/* Messages Area */}
          <div className="h-[500px] overflow-y-auto p-6">
            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
            {isTyping && <TypingIndicator />}
            <div ref={chatEndRef} />
          </div>

          {/* Suggestion Chips */}
          <div className="px-6 pb-3 flex flex-wrap gap-2">
            {suggestionChips.map((chip) => (
              <button
                key={chip}
                onClick={() => handleSuggestion(chip)}
                className="px-3 py-1.5 text-xs bg-[#0F1419] border border-[#2D333B] text-[#8B949E] rounded-full hover:border-[#D4A853] hover:text-[#F0F0F0] transition-all"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Job Selection Context */}
          <div className="px-6 py-3 border-t border-[#2D333B] bg-[#1A1F26] flex items-center gap-3">
            <span className="text-xs text-[#8B949E] whitespace-nowrap">Context:</span>
            <select 
              value={selectedJobId || ''} 
              onChange={(e) => setSelectedJobId(e.target.value ? Number(e.target.value) : undefined)}
              className="flex-1 bg-[#0F1419] border border-[#2D333B] rounded-lg px-3 py-2 text-sm text-[#F0F0F0] outline-none focus:border-[#D4A853] transition-colors appearance-none cursor-pointer"
            >
              <option value="">General Career Chat (No specific job)</option>
              {jobData?.jobs?.map((j: any) => (
                <option key={j.id} value={j.id}>
                  {j.title} at {j.companyName}
                </option>
              ))}
            </select>
          </div>

          {/* Input Bar */}
          <div className="p-4 border-t border-[#2D333B]">
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Ask about your job fit..."
                className="flex-1 bg-[#0F1419] border border-[#2D333B] rounded-xl px-5 py-3.5 text-sm text-[#F0F0F0] placeholder:text-[#8B949E] outline-none focus:border-[#D4A853] transition-colors"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || isTyping}
                className="w-11 h-11 gradient-amber rounded-xl flex items-center justify-center text-[#0F1419] hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 transition-all"
              >
                {isTyping ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
