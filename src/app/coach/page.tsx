'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  MOCK_COACH_CONTEXT,
  MOCK_COACH_SUGGESTIONS,
  getMockCoachReply,
  type MockCoachMessage,
} from '@/lib/mock/coach';

export default function CoachPage() {
  const [messages, setMessages] = useState<MockCoachMessage[]>([
    {
      id: 'init',
      sender: 'coach',
      text: 'Hi! Ask me anything about your current step.',
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);
  const nextIdRef = useRef(1);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const sendMessage = (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || isTyping) return;
    if (!textOverride) setInput('');

    const uid = `u-${nextIdRef.current++}`;
    const userMsg: MockCoachMessage = {
      id: uid,
      sender: 'user',
      text: query,
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    const replyText = getMockCoachReply(query);
    const cid = `c-${nextIdRef.current++}`;
    setTimeout(() => {
      setIsTyping(false);
      setMessages((prev) => [
        ...prev,
        { id: cid, sender: 'coach', text: replyText },
      ]);
    }, 650);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="tag bg-butter text-xs">Preview</span>
          <span className="tag bg-lilac text-xs">Sample replies, AI not connected</span>
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-5xl text-ink leading-tight">
          AI Coach
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-6 items-start">
        {/* Left: Context Card */}
        <div className="c bg-lilac p-5 flex flex-col gap-3 items-start">
          <h2 className="font-display font-bold text-xl text-ink">Right now</h2>
          <span className="tag bg-card text-xs">{MOCK_COACH_CONTEXT.projectTitle}</span>
          <span className="tag bg-butter text-xs">{MOCK_COACH_CONTEXT.videoTimestamp}</span>
          <span className="tag bg-sage text-xs">{MOCK_COACH_CONTEXT.currentStep}</span>
          <p className="text-sm text-ink/85">
            Your coach sees this context plus what you type.
          </p>
          <Link
            href="/projects/beginner-practice-square"
            className="bt bg-card text-sm px-4 py-2 min-h-[42px]"
          >
            Open workspace →
          </Link>
        </div>

        {/* Right: Chat Panel */}
        <div className="c bg-card p-5 flex flex-col gap-3">
          <div
            ref={feedRef}
            className="min-h-[300px] max-h-[420px] overflow-y-auto flex flex-col gap-3 p-1.5"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`border-3 border-ink rounded-[16px] px-4 py-2.5 max-w-[85%] shadow-[4px_4px_0_#2A2528] text-sm sm:text-base ${
                  msg.sender === 'user'
                    ? 'bg-card self-end font-medium'
                    : 'bg-sage self-start'
                }`}
              >
                {msg.text}
              </div>
            ))}

            {isTyping && (
              <div className="border-3 border-ink rounded-[16px] px-4 py-3 bg-sage self-start shadow-[4px_4px_0_#2A2528] flex gap-1.5">
                <span className="dt" />
                <span className="dt" />
                <span className="dt" />
              </div>
            )}
          </div>

          {/* Suggested Quick Prompts */}
          <div className="flex gap-2 flex-wrap">
            {MOCK_COACH_SUGGESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="tb text-xs px-3 py-1.5 min-h-[36px]"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Row */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about this step"
              aria-label="Ask the coach"
              className="in flex-1"
            />
            <button type="submit" className="bt bg-sage px-5">
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
