'use client';

import React, { useState, useEffect, useSyncExternalStore } from 'react';

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

function getOnlineSnapshot() {
  return navigator.onLine;
}

function getServerSnapshot() {
  return true;
}

export default function OfflineBanner() {
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getServerSnapshot
  );
  const [showBackOnline, setShowBackOnline] = useState(false);
  const [wasOffline, setWasOffline] = useState(!isOnline);

  if (!isOnline && !wasOffline) {
    setWasOffline(true);
  } else if (isOnline && wasOffline) {
    setWasOffline(false);
    setShowBackOnline(true);
  }

  useEffect(() => {
    if (!showBackOnline) return;
    const timer = setTimeout(() => setShowBackOnline(false), 3000);
    return () => clearTimeout(timer);
  }, [showBackOnline]);

  if (isOnline && !showBackOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-[14px] border-3 border-ink font-display font-bold text-sm text-ink shadow-[5px_5px_0_#2A2528] transition-all duration-300"
      style={{
        backgroundColor: !isOnline ? 'var(--pk)' : 'var(--sg)',
      }}
    >
      {!isOnline
        ? 'You are offline. Changes may not save until you reconnect.'
        : 'Back online!'}
    </div>
  );
}
