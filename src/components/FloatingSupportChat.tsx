import React from 'react';
import { MessageSquare } from 'lucide-react';
import type { Language } from '../types/visa';

interface FloatingSupportChatProps {
  language: Language;
  activeDestination?: string;
}

const MESSENGER_URL = 'https://m.me/405827462619152';

export function FloatingSupportChat({
  language,
}: FloatingSupportChatProps) {
  const isVi = language === 'vi';

  return (
    <div className="fixed bottom-5 right-5 z-40">
      <a
        href={MESSENGER_URL}
        target="_blank"
        rel="noopener noreferrer"
        data-testid="messenger-consult-link"
        aria-label={isVi ? 'Tư vấn Visa nhanh qua Facebook Messenger' : 'Visa Support via Facebook Messenger'}
        className="inline-flex items-center gap-2 p-3.5 sm:px-4 sm:py-3 rounded-full sm:rounded-2xl bg-[#F16334] hover:bg-[#D95226] text-white text-xs font-bold shadow-lg transition-colors"
      >
        <MessageSquare className="w-5 h-5 sm:w-4 sm:h-4" />
        <span className="hidden sm:inline">{isVi ? 'Tư vấn Visa nhanh' : 'Visa Support'}</span>
      </a>
    </div>
  );
}
