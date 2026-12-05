import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, X, Bot, User, RefreshCw, Mic, Volume2, VolumeX, Info } from 'lucide-react';
import { geminiService } from '../services/geminiService';

interface Message {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  meta?: string;
  timestamp: string;
}

interface AICopilotModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedState?: string;
}

export const AICopilotModal: React.FC<AICopilotModalProps> = ({
  isOpen,
  onClose,
  selectedState = 'All States'
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: `Hello. I am **TERRAVION AI Copilot**. I answer questions strictly from the active dashboard datasets (monitored sectors, Open-Meteo weather feeds, virtual sensor nodes, and incident reports).\n\nI cannot invent readings or publish official alerts. What would you like to inspect?`,
      meta: 'Grounded Telemetry Assistant',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const speak = (text: string) => {
    if (!ttsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.replace(/[*#_`]/g, ''));
    utter.rate = 1.0;
    window.speechSynthesis.speak(utter);
  };

  const handleVoiceInput = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setMessages(prev => [
        ...prev,
        {
          id: `sys-${Date.now()}`,
          sender: 'assistant',
          text: 'Voice recognition is not supported in this browser.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      return;
    }
    const recognition = new SpeechRec();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    setIsListening(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) setInputQuery(transcript);
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const handleSend = async (queryToSend?: string) => {
    const q = (queryToSend || inputQuery).trim();
    if (!q || isLoading) return;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: q,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    if (!queryToSend) setInputQuery('');
    setIsLoading(true);

    try {
      const reply = await geminiService.askDisasterCopilot(q, { selectedState });
      const assistantMsg: Message = {
        id: `a-${Date.now() + 1}`,
        sender: 'assistant',
        text: reply.answer,
        meta: `${reply.modelUsed} · Sources: ${reply.groundedSources.join(', ')}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, assistantMsg]);
      speak(reply.answer);
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text: `Unable to query Copilot backend: ${err?.message || 'Service unavailable'}. Please verify backend connectivity.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const quickPrompts = [
    'Why is Tawang showing elevated landslide susceptibility?',
    'Which monitored districts have the highest rainfall?',
    'Summarize unresolved incident reports.',
    'Check virtual sensor anomalies and offline nodes.'
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-end sm:justify-center p-0 sm:p-4 bg-[#14243A]/40 backdrop-blur-xs animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-label="TERRAVION AI Copilot"
    >
      <div className="bg-white border border-[#DCE5EF] w-full sm:max-w-2xl h-[90vh] sm:h-[660px] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden text-[#14243A]">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#F5F8FC] border-b border-[#DCE5EF] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#2563EB] flex items-center justify-center text-white shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-[#14243A]">TERRAVION AI Copilot</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#ECFEFF] text-[#0E7490] border border-[#A5F3FC]">
                  Context-Grounded
                </span>
              </div>
              <p className="text-[11px] text-[#64748B]">
                Scope: {selectedState} · Read-only analytical assistant
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (ttsEnabled) window.speechSynthesis?.cancel();
                setTtsEnabled(!ttsEnabled);
              }}
              className={`p-2 rounded-lg border text-xs ${
                ttsEnabled ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#2563EB]' : 'bg-white border-[#DCE5EF] text-[#64748B]'
              }`}
              title={ttsEnabled ? 'Disable Read Aloud' : 'Enable Read Aloud'}
              aria-label="Toggle text-to-speech"
            >
              {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMessages([messages[0]])}
              className="p-2 rounded-lg bg-white hover:bg-[#EEF4FA] text-[#64748B] hover:text-[#14243A] border border-[#DCE5EF]"
              title="Reset Conversation"
              aria-label="Reset Conversation"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-white hover:bg-[#FEF2F2] text-[#64748B] hover:text-[#DC2626] border border-[#DCE5EF]"
              aria-label="Close Copilot"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Guardrail strip */}
        <div className="px-4 py-1.5 bg-[#EEF4FA] border-b border-[#DCE5EF] text-[10px] text-[#64748B] flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-[#089DAD] shrink-0" />
          <span>Answers strictly from authorized application data. Cannot publish alerts or dispatch emergency units.</span>
        </div>

        {/* Chat Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#F5F8FC]">
          {messages.map(msg => (
            <div key={msg.id} className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.sender === 'assistant' && (
                <div className="w-7 h-7 rounded-lg bg-[#ECFEFF] border border-[#A5F3FC] flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4 text-[#089DAD]" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-[13px] leading-relaxed shadow-2xs ${
                  msg.sender === 'user'
                    ? 'bg-[#2563EB] text-white rounded-br-none'
                    : 'bg-white border border-[#DCE5EF] text-[#14243A] rounded-bl-none'
                }`}
              >
                <div className="whitespace-pre-line">{msg.text}</div>
                <div
                  className={`mt-1.5 text-[10px] flex items-center justify-between gap-2 ${
                    msg.sender === 'user' ? 'text-blue-100' : 'text-[#64748B]'
                  }`}
                >
                  {msg.meta && <span className="truncate">{msg.meta}</span>}
                  <span className="font-mono-num shrink-0">{msg.timestamp}</span>
                </div>
              </div>

              {msg.sender === 'user' && (
                <div className="w-7 h-7 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4 text-[#2563EB]" />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-3 justify-start items-center">
              <div className="w-7 h-7 rounded-lg bg-[#ECFEFF] border border-[#A5F3FC] flex items-center justify-center">
                <Bot className="w-4 h-4 text-[#089DAD] animate-pulse" />
              </div>
              <div className="bg-white border border-[#DCE5EF] rounded-2xl rounded-bl-none px-4 py-2.5 text-xs text-[#64748B]">
                Querying authorized telemetry snapshot...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Prompts */}
        <div className="px-4 py-2 bg-white border-t border-[#DCE5EF] flex items-center gap-2 overflow-x-auto">
          {quickPrompts.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSend(p)}
              disabled={isLoading}
              className="text-[11px] whitespace-nowrap bg-[#F5F8FC] hover:bg-[#EFF6FF] hover:text-[#2563EB] hover:border-[#BFDBFE] border border-[#DCE5EF] px-3 py-1.5 rounded-full text-[#475569] transition-colors shrink-0"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-3 bg-white border-t border-[#DCE5EF] flex items-center gap-2">
          <button
            type="button"
            onClick={handleVoiceInput}
            className={`p-2.5 rounded-xl border transition-colors ${
              isListening
                ? 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
                : 'bg-[#F5F8FC] border-[#DCE5EF] text-[#64748B] hover:text-[#14243A]'
            }`}
            title="Voice Input"
            aria-label="Voice Input"
          >
            <Mic className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={inputQuery}
            onChange={e => setInputQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') handleSend();
            }}
            placeholder="Ask about monitored districts, rainfall, sensors, or unresolved incidents..."
            className="flex-1 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl px-4 py-2.5 text-xs text-[#14243A] placeholder-[#64748B] focus:outline-none focus:border-[#2563EB]"
          />
          <button
            type="button"
            onClick={() => handleSend()}
            disabled={!inputQuery.trim() || isLoading}
            className="p-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 disabled:opacity-40 text-white transition-colors"
            aria-label="Send query"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
