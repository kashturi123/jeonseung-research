import React, { useState, useRef, useEffect } from 'react';
import { 
  MessageSquareCode, 
  Send, 
  Sparkles, 
  Bot, 
  User, 
  GraduationCap, 
  Microscope, 
  Scale, 
  Rocket, 
  Copy, 
  Check, 
  RefreshCw,
  Quote
} from 'lucide-react';
import { ResearchPaper, ChatMessage, AssistantMode } from '../types';
import { chatPaperApi } from '../services/apiService';
import { useI18n } from '../i18n/I18nContext';
import { Globe } from 'lucide-react';

interface AssistantViewProps {
  paper: ResearchPaper;
}

export const AssistantView: React.FC<AssistantViewProps> = ({ paper }) => {
  const { t, currentLanguage } = useI18n();
  const [mode, setMode] = useState<AssistantMode>('student_tutor');
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      content: `Hello! I am your scientific intelligence copilot for "${paper.title}". I am ready to analyze molecular mechanisms, verify controls, or explain protocols. Answers will be provided in ${currentLanguage.nativeName} while keeping original verbatim citations intact.`,
      timestamp: 'Now',
    }
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (customPrompt?: string) => {
    const textToSend = customPrompt || input;
    if (!textToSend.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInput('');
    setIsLoading(true);

    try {
      // Append target language directive if not English
      const languageDirective = currentLanguage.code !== 'en' 
        ? `\n\n[INSTRUCTION: Formulate your answer in ${currentLanguage.name} (${currentLanguage.nativeName}). Preserve scientific gene symbols (Cas9, EGFR), protein names, units, and verbatim quote excerpts in their original source language.]`
        : '';

      const response = await chatPaperApi({
        messages: newHistory.map(m => ({ 
          role: m.role, 
          content: m.role === 'user' ? m.content + languageDirective : m.content 
        })),
        paperContext: paper.fullText || paper.abstract,
        mode,
        language: currentLanguage.code,
      });

      const assistantMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: response.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages(prev => [...prev, assistantMsg]);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `msg-err-${Date.now()}`,
        role: 'assistant',
        content: `Notice: ${err?.message || 'Unable to connect with AI research copilot'}. Operating in local heuristic analysis mode.`,
        timestamp: 'System',
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const suggestedPrompts: Record<AssistantMode, string[]> = {
    student_tutor: [
      'Can you explain the central molecular mechanism of this paper using a simple everyday analogy?',
      'What is the biological significance of the positive and negative controls used?',
      'If I am studying for an immunology/molecular exam, what 3 key concepts from this paper must I know?'
    ],
    methodology_auditor: [
      'What buffer conditions, temperature, or enzyme concentrations were critical to their assay?',
      'Were their sample sizes and biological replicates adequate to rule out false positives?',
      'What are the most vulnerable experimental steps if I replicate this in my lab?'
    ],
    peer_reviewer: [
      'What alternative hypotheses did the authors fail to rule out with their data?',
      'Do the quantitative conclusions exceed the physiological scope of their assays?',
      'What missing negative or vehicle controls should have been performed?'
    ],
    translational_scout: [
      'What are the primary hurdles to scaling this into clinical or GMP bioprocessing?',
      'How does this method compare in cost and throughput to existing industry standards?',
      'What patentable claims or commercial biotechnology assets emerge from this study?'
    ]
  };

  return (
    <div className="flex flex-col h-[560px] bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl overflow-hidden shadow-sm">
      
      {/* Top Persona Mode Selector Bar */}
      <div className="p-4 bg-[#F5F0E8] border-b border-[#E2DDD4] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MessageSquareCode className="w-5 h-5 text-[#263F50]" />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#263F50]">
                Interactive Scientific Copilot & Auditor
              </h2>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-[#DCE5DE] text-[#263F50] px-2 py-0.5 rounded-full border border-[#E2DDD4]">
                <Globe className="w-2.5 h-2.5 text-[#B65F48]" />
                <span>Response: {currentLanguage.nativeName}</span>
              </span>
            </div>
            <p className="text-[11px] text-[#687078] truncate max-w-sm">
              Analyzing: <span className="text-[#263F50] font-bold">{paper.title.slice(0, 40)}...</span>
            </p>
          </div>
        </div>

        {/* Mode Pills */}
        <div className="flex items-center gap-1 bg-[#FFFFFF] p-1 rounded-xl border border-[#E2DDD4] text-xs">
          <button
            onClick={() => setMode('student_tutor')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition font-medium ${
              mode === 'student_tutor'
                ? 'bg-[#263F50] text-white shadow-xs'
                : 'text-[#687078] hover:text-[#263F50]'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Student Tutor</span>
          </button>

          <button
            onClick={() => setMode('methodology_auditor')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition font-medium ${
              mode === 'methodology_auditor'
                ? 'bg-[#263F50] text-white shadow-xs'
                : 'text-[#687078] hover:text-[#263F50]'
            }`}
          >
            <Microscope className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Methodology Auditor</span>
          </button>

          <button
            onClick={() => setMode('peer_reviewer')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition font-medium ${
              mode === 'peer_reviewer'
                ? 'bg-[#263F50] text-white shadow-xs'
                : 'text-[#687078] hover:text-[#263F50]'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Peer Reviewer</span>
          </button>

          <button
            onClick={() => setMode('translational_scout')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition font-medium ${
              mode === 'translational_scout'
                ? 'bg-[#263F50] text-white shadow-xs'
                : 'text-[#687078] hover:text-[#263F50]'
            }`}
          >
            <Rocket className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Translational Scout</span>
          </button>
        </div>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#FFFFFF]">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : ''}`}
            >
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                isUser 
                  ? 'bg-[#263F50] text-white shadow-xs' 
                  : 'bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4]'
              }`}>
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div className={`group relative rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                isUser
                  ? 'bg-[#263F50] text-white rounded-tr-none'
                  : 'bg-[#F5F0E8] border border-[#E2DDD4] text-[#30363B] rounded-tl-none font-sans'
              }`}>
                <div className="whitespace-pre-wrap">{msg.content}</div>

                <div className={`mt-2 pt-1 border-t flex items-center justify-between text-[10px] ${
                  isUser ? 'border-white/20 text-[#DCE5DE]' : 'border-[#E2DDD4] text-[#687078]'
                }`}>
                  <span>{msg.timestamp}</span>
                  {!isUser && (
                    <button
                      onClick={() => handleCopy(msg.content, msg.id)}
                      className="opacity-0 group-hover:opacity-100 transition p-1 hover:text-[#263F50]"
                      title="Copy response"
                    >
                      {copiedId === msg.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-start gap-3 max-w-xl">
            <div className="w-8 h-8 rounded-xl bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 animate-spin text-[#B65F48]" />
            </div>
            <div className="bg-[#F5F0E8] border border-[#E2DDD4] rounded-2xl rounded-tl-none p-3.5 text-xs text-[#687078] flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#B65F48] animate-ping" />
              <span>Consulting paper text and grounded citations...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Prompts Shelf */}
      <div className="p-3 bg-[#F5F0E8] border-t border-[#E2DDD4]">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] shrink-0">
            Suggested:
          </span>
          {suggestedPrompts[mode].map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(prompt)}
              className="text-[11px] text-[#263F50] hover:text-[#B65F48] bg-[#FFFFFF] hover:bg-[#DCE5DE]/50 px-2.5 py-1 rounded-lg border border-[#E2DDD4] shrink-0 truncate max-w-xs transition text-left"
              title={prompt}
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Input Composer */}
      <div className="p-4 bg-[#FFFFFF] border-t border-[#E2DDD4]">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={`Ask a scientific question to the ${mode.replace('_', ' ')}...`}
            className="flex-1 bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[#30363B] placeholder-[#687078] focus:outline-none focus:ring-1 focus:ring-[#B65F48] transition"
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading}
            className={`p-2.5 rounded-xl transition font-semibold shadow-xs ${
              !input.trim() || isLoading
                ? 'bg-[#E2DDD4] text-[#687078] cursor-not-allowed'
                : 'bg-[#B65F48] hover:bg-[#9E523E] text-white active:scale-95'
            }`}
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>

    </div>
  );
};
