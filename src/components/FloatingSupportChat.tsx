import React, { useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import type { Language } from '../types/visa';

interface FloatingSupportChatProps {
  language: Language;
  activeDestination?: string;
}

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
}

export function FloatingSupportChat({
  language,
  activeDestination,
}: FloatingSupportChatProps) {
  const isVi = language === 'vi';
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      text: isVi
        ? 'Chào bạn! Tôi là chuyên viên tư vấn GlobalVisa. Bạn đang muốn hỏi thủ tục hay tỷ lệ đậu cho quốc gia nào trong 34 nước (Mỹ, Canada, Úc, New Zealand, Anh, 29 nước Schengen)?'
        : 'Hello! I am your GlobalVisa advisor. Which of our 34 destinations (US, Canada, Australia, NZ, UK, 29 Schengen countries) can I help you with?',
    },
  ]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/consult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          destinationCountry: activeDestination || '',
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Không thể kết nối trợ lý tư vấn.');
      }
      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text:
            err instanceof Error
              ? err.message
              : 'Dịch vụ tư vấn tạm thời gián đoạn. Vui lòng thử lại.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = isVi
    ? [
        'Hồ sơ Visa Mỹ B1/B2 cần chuẩn bị gì?',
        'Đi Pháp, Ý, Thụy Sĩ nộp Visa Schengen nước nào?',
        'Sổ tiết kiệm xin Visa Úc cần bao nhiêu?',
      ]
    : [
        'What documents are required for US B1/B2 Visa?',
        'Which Schengen embassy should I apply to?',
      ];

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <div className="w-[340px] sm:w-[380px] bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[540px]">
          <div className="bg-[#141517] text-white px-4 py-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold">
                {isVi ? 'Tư vấn Visa Trực tuyến' : 'Visa Consultation'}
              </div>
              <div className="text-[11px] text-[#FF7D52]">
                {activeDestination
                  ? `${isVi ? 'Đang xem:' : 'Viewing:'} ${activeDestination}`
                  : isVi
                    ? 'Hỗ trợ 34 quốc gia · Thinking Mode'
                    : '34 Destinations · Thinking Mode'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng khung chat"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-[#1D1F24]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F5F6F8]">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-[#F16334] text-white'
                      : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-xs text-slate-500">
                {isVi ? 'Chuyên viên đang phân tích hồ sơ...' : 'Analyzing your inquiry...'}
              </div>
            )}
          </div>

          <div className="px-3 pt-2 pb-1 bg-white border-t border-slate-100 flex flex-wrap gap-1.5">
            {quickPrompts.map((qp) => (
              <button
                key={qp}
                type="button"
                onClick={() => sendMessage(qp)}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-[#F5F6F8] hover:bg-[#FFF3EE] hover:text-[#D44A1E] text-slate-700 text-left transition-colors"
              >
                {qp}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isVi ? 'Nhập câu hỏi về hồ sơ visa...' : 'Ask about visa requirements...'}
              className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F16334]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Gửi tin nhắn tư vấn"
              className="w-9 h-9 rounded-xl bg-[#F16334] hover:bg-[#D95226] text-white flex items-center justify-center disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={isVi ? 'Tư vấn Visa nhanh' : 'Visa Support'}
          className="inline-flex items-center gap-2 p-3.5 sm:px-4 sm:py-3 rounded-full sm:rounded-2xl bg-[#F16334] hover:bg-[#D95226] text-white text-xs font-bold shadow-lg transition-colors"
        >
          <MessageSquare className="w-5 h-5 sm:w-4 sm:h-4" />
          <span className="hidden sm:inline">{isVi ? 'Tư vấn Visa nhanh' : 'Visa Support'}</span>
        </button>
      )}
    </div>
  );
}
