'use client';

import React, { useEffect, useState } from 'react';
import type {
  GmailConnectionStatus,
  GmailMessageDetail,
  GmailMessageSummary,
} from '@/lib/gmail/client';

interface InboxClientProps {
  initialStatus: GmailConnectionStatus;
  initialError?: string;
  justConnected?: boolean;
}

export default function InboxClient({
  initialStatus,
  initialError,
  justConnected,
}: InboxClientProps) {
  const [status, setStatus] = useState<GmailConnectionStatus>(initialStatus);
  const [messages, setMessages] = useState<GmailMessageSummary[]>([]);
  const [selectedMsg, setSelectedMsg] = useState<GmailMessageDetail | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingList, setLoadingList] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(() => {
    if (initialError === 'gmail_not_configured') {
      return 'Google OAuth credentials (GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, GMAIL_TOKEN_ENCRYPTION_KEY) are not configured yet.';
    }
    if (initialError === 'invalid_state') {
      return 'OAuth state verification failed. Please try connecting again.';
    }
    if (initialError) {
      return `Gmail authorization error: ${initialError}`;
    }
    return null;
  });
  const [notice, setNotice] = useState<string | null>(
    justConnected ? 'Gmail account connected!' : null
  );

  // Compose / Reply state
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeTo, setComposeTo] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [sending, setSending] = useState(false);

  const loadInbox = async (q = '') => {
    setLoadingList(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/gmail/messages?q=${encodeURIComponent(q)}`,
        { cache: 'no-store' }
      );
      const data = (await res.json()) as {
        messages?: GmailMessageSummary[];
        error?: string;
        reconnectRequired?: boolean;
      };
      if (!res.ok) {
        if (data.reconnectRequired) {
          setStatus((s) => ({ ...s, connected: false, status: 'revoked' }));
        }
        setErrorMsg(data.error || 'Unable to load inbox.');
        return;
      }
      setMessages(data.messages ?? []);
    } catch {
      setErrorMsg('Network error loading Gmail inbox.');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    if (!status.connected) return;
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch('/api/gmail/messages', { cache: 'no-store' });
        const data = (await res.json()) as {
          messages?: GmailMessageSummary[];
          error?: string;
          reconnectRequired?: boolean;
        };
        if (cancelled) return;
        if (!res.ok) {
          if (data.reconnectRequired) {
            setStatus((s) => ({ ...s, connected: false, status: 'revoked' }));
          }
          setErrorMsg(data.error || 'Unable to load inbox.');
          return;
        }
        setMessages(data.messages ?? []);
      } catch {
        if (!cancelled) setErrorMsg('Network error loading Gmail inbox.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [status.connected]);

  const openMessage = async (id: string) => {
    setLoadingDetail(true);
    setErrorMsg(null);
    setReplyBody('');
    try {
      const res = await fetch(`/api/gmail/messages/${encodeURIComponent(id)}`, {
        cache: 'no-store',
      });
      const data = (await res.json()) as {
        message?: GmailMessageDetail;
        error?: string;
        reconnectRequired?: boolean;
      };
      if (!res.ok || !data.message) {
        if (data.reconnectRequired) {
          setStatus((s) => ({ ...s, connected: false, status: 'revoked' }));
        }
        setErrorMsg(data.error || 'Could not load email.');
        return;
      }
      setSelectedMsg(data.message);
    } catch {
      setErrorMsg('Failed to read email.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleDisconnect = async () => {
    setErrorMsg(null);
    const res = await fetch('/api/gmail/disconnect', { method: 'POST' });
    if (res.ok) {
      setStatus({
        configured: status.configured,
        connected: false,
        status: 'disconnected',
        email: null,
      });
      setMessages([]);
      setSelectedMsg(null);
      setNotice('Gmail disconnected.');
    } else {
      setErrorMsg('Failed to disconnect Gmail.');
    }
  };

  const handleComposeSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/gmail/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: composeTo,
          subject: composeSubject,
          body: composeBody,
        }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        error?: string;
        reconnectRequired?: boolean;
      };
      if (!res.ok || !data.success) {
        if (data.reconnectRequired) {
          setStatus((s) => ({ ...s, connected: false, status: 'revoked' }));
        }
        setErrorMsg(data.error || 'Failed to send email.');
        return;
      }
      setComposeOpen(false);
      setComposeTo('');
      setComposeSubject('');
      setComposeBody('');
      setNotice('Email sent!');
      void loadInbox(searchQuery);
    } finally {
      setSending(false);
    }
  };

  const handleReplySend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMsg || !replyBody.trim()) return;
    setSending(true);
    setErrorMsg(null);
    try {
      const replySubject = selectedMsg.subject.startsWith('Re:')
        ? selectedMsg.subject
        : `Re: ${selectedMsg.subject}`;
      const res = await fetch('/api/gmail/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: selectedMsg.from,
          subject: replySubject,
          body: replyBody,
          threadId: selectedMsg.threadId,
          inReplyTo: selectedMsg.messageIdHeader,
          references: selectedMsg.referencesHeader
            ? `${selectedMsg.referencesHeader} ${selectedMsg.messageIdHeader}`.trim()
            : selectedMsg.messageIdHeader,
        }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        error?: string;
        reconnectRequired?: boolean;
      };
      if (!res.ok || !data.success) {
        if (data.reconnectRequired) {
          setStatus((s) => ({ ...s, connected: false, status: 'revoked' }));
        }
        setErrorMsg(data.error || 'Failed to send reply.');
        return;
      }
      setReplyBody('');
      setNotice('Reply sent!');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="tag bg-butter text-xs">Gmail OAuth 2.0</span>
          {status.connected && status.email ? (
            <span className="tag bg-sage text-xs">Connected: {status.email}</span>
          ) : status.status === 'revoked' ? (
            <span className="tag bg-pink text-xs">Authorization expired</span>
          ) : (
            <span className="tag bg-card text-xs">Not connected</span>
          )}
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-5xl text-ink leading-tight">
          Maker Inbox
        </h1>
      </div>

      {notice && <span className="tag bg-sage text-xs self-start">{notice}</span>}
      {errorMsg && (
        <div className="c bg-pink p-4 text-sm font-medium text-ink" role="alert">
          {errorMsg}
        </div>
      )}

      {/* Connection Bar */}
      <div className="c bg-lilac p-5 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex flex-col gap-1">
          <h2 className="font-display font-bold text-xl">
            {status.connected
              ? 'Your Gmail is connected'
              : status.status === 'revoked'
              ? 'Reconnect your Gmail account'
              : 'Connect your Gmail account'}
          </h2>
          <p className="text-sm text-ink/80">
            {status.connected
              ? 'Read buyer/creator messages, search your inbox, compose, and reply inside Knots.'
              : 'Uses separate Google OAuth 2.0 authorization with encrypted server-side refresh tokens.'}
          </p>
        </div>

        <div className="flex gap-2.5 flex-wrap">
          {!status.connected ? (
            <a
              href="/api/gmail/oauth/start"
              className="bt bg-sage text-sm px-5 py-2.5"
            >
              {status.status === 'revoked' ? 'Reconnect Gmail' : 'Connect Gmail'}
            </a>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setComposeOpen((v) => !v)}
                className="bt bg-butter text-sm px-5 py-2"
              >
                {composeOpen ? 'Close compose' : 'Compose'}
              </button>
              <button
                type="button"
                onClick={() => void handleDisconnect()}
                className="tb bg-pink text-sm px-4 py-2"
              >
                Disconnect
              </button>
            </>
          )}
        </div>
      </div>

      {/* Compose Form */}
      {status.connected && composeOpen && (
        <form onSubmit={handleComposeSend} className="c bg-butter p-5 flex flex-col gap-3">
          <h2 className="font-display font-bold text-xl">New email</h2>
          <input
            type="email"
            required
            value={composeTo}
            onChange={(e) => setComposeTo(e.target.value)}
            placeholder="To (e.g. maker@example.com)"
            aria-label="Recipient email"
            className="in"
          />
          <input
            type="text"
            required
            value={composeSubject}
            onChange={(e) => setComposeSubject(e.target.value)}
            placeholder="Subject"
            aria-label="Email subject"
            className="in"
          />
          <textarea
            required
            rows={5}
            value={composeBody}
            onChange={(e) => setComposeBody(e.target.value)}
            placeholder="Write your message..."
            aria-label="Email body"
            className="in min-h-[120px]"
          />
          <button
            type="submit"
            disabled={sending}
            className="bt bg-sage self-end px-6"
          >
            {sending ? 'Sending...' : 'Send email'}
          </button>
        </form>
      )}

      {/* Search & Inbox / Reader Split */}
      {status.connected && (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadInbox(searchQuery);
            }}
            className="flex gap-2.5 flex-wrap"
          >
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Gmail (e.g. yarn, order, from:etsy)"
              aria-label="Search emails"
              className="in flex-1 min-w-[220px]"
            />
            <button type="submit" className="bt bg-card px-5">
              Search
            </button>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                void loadInbox('');
              }}
              className="tb bg-card px-4"
            >
              Refresh
            </button>
          </form>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-6 items-start">
            {/* Message List */}
            <div className="c bg-card p-4 flex flex-col gap-2.5">
              <h2 className="font-display font-bold text-lg">Inbox</h2>
              {loadingList ? (
                <p className="text-sm text-ink/70 py-4">Loading messages...</p>
              ) : messages.length > 0 ? (
                messages.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => void openMessage(m.id)}
                    className={`c text-left p-3 flex flex-col gap-1 transition-colors cursor-pointer ${
                      selectedMsg?.id === m.id
                        ? 'bg-butter'
                        : m.unread
                        ? 'bg-pink/40'
                        : 'bg-cream'
                    }`}
                  >
                    <div className="flex justify-between gap-2 items-center">
                      <b className="font-display text-sm truncate">{m.from}</b>
                      {m.unread && (
                        <span className="tag bg-pink text-[10px] px-2 py-0">New</span>
                      )}
                    </div>
                    <span className="font-bold text-sm truncate">{m.subject}</span>
                    <span className="text-xs text-ink/75 line-clamp-2">{m.snippet}</span>
                  </button>
                ))
              ) : (
                <p className="text-sm text-ink/75 py-4">No messages found.</p>
              )}
            </div>

            {/* Message Detail & Reply */}
            <div className="c bg-card p-5 flex flex-col gap-4 min-h-[300px]">
              {loadingDetail ? (
                <p className="text-sm text-ink/70">Loading email...</p>
              ) : selectedMsg ? (
                <>
                  <div className="border-b-3 border-dashed border-ink pb-3 flex flex-col gap-1">
                    <h2 className="font-display font-bold text-xl">
                      {selectedMsg.subject}
                    </h2>
                    <p className="text-xs text-ink/80">
                      <b>From:</b> {selectedMsg.from}
                    </p>
                    {selectedMsg.date && (
                      <p className="text-xs text-ink/65">{selectedMsg.date}</p>
                    )}
                  </div>

                  <pre className="whitespace-pre-wrap font-body text-sm text-ink leading-relaxed max-h-[340px] overflow-y-auto">
                    {selectedMsg.bodyText}
                  </pre>

                  <form
                    onSubmit={handleReplySend}
                    className="pt-3 border-t-3 border-dashed border-ink flex flex-col gap-2.5"
                  >
                    <textarea
                      required
                      rows={3}
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      placeholder={`Reply to ${selectedMsg.from}...`}
                      aria-label="Reply message"
                      className="in min-h-[84px] text-sm"
                    />
                    <button
                      type="submit"
                      disabled={sending}
                      className="bt bg-sage self-end px-5 text-sm"
                    >
                      {sending ? 'Sending...' : 'Send reply'}
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex flex-col gap-2 justify-center items-start py-8">
                  <h2 className="font-display font-bold text-xl">Select a message</h2>
                  <p className="text-sm text-ink/75">
                    Click any email on the left to read it and reply directly from Knots.
                  </p>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
