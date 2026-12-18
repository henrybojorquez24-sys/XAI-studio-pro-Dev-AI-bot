import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, LogOut, ShieldCheck, UserCheck, X } from 'lucide-react';
import { isTrustedOAuthOrigin } from '../lib/oauthOrigin';

export interface OAuthStatus {
  connected: boolean;
  provider: 'google' | 'github' | null;
  user: {
    name: string;
    email?: string;
    avatar?: string;
  } | null;
  configuredProviders: {
    google: boolean;
    github: boolean;
  };
}

interface OAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  status: OAuthStatus | null;
  onStatusChange: (status: OAuthStatus) => void;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export const OAuthModal: React.FC<OAuthModalProps> = ({
  isOpen,
  onClose,
  status,
  onStatusChange,
  onNotify,
}) => {
  const [connectingProvider, setConnectingProvider] = useState<'google' | 'github' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const callbackUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : '';

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const refreshStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status', { credentials: 'include' });
      if (!res.ok) return null;
      const data = (await res.json()) as OAuthStatus;
      onStatusChange(data);
      return data;
    } catch {
      return null;
    }
  }, [onStatusChange]);

  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (!popupRef.current || event.source !== popupRef.current) return;

      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopPolling();
        popupRef.current = null;
        setConnectingProvider(null);
        setError(null);
        await refreshStatus();
        onNotify('Sesión OAuth conectada correctamente');
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopPolling();
        popupRef.current = null;
        setConnectingProvider(null);
        const msg = event.data.error || 'No se pudo completar la autenticación OAuth';
        setError(msg);
        onNotify(msg, 'error');
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopPolling();
    };
  }, [onNotify, refreshStatus, stopPolling]);

  const handleConnect = async (provider: 'google' | 'github') => {
    setError(null);
    setConnectingProvider(provider);
    try {
      const response = await fetch(`/api/auth/url?provider=${provider}`, {
        credentials: 'include',
      });
      const payload = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !payload.url) {
        throw new Error(payload.error || 'No se pudo obtener la URL de autorización');
      }

      const popup = window.open(payload.url, 'oauth_popup', 'width=600,height=700');
      if (!popup) {
        setConnectingProvider(null);
        setError('Permite las ventanas emergentes (popups) en tu navegador para continuar.');
        return;
      }

      popupRef.current = popup;
      stopPolling();
      pollTimerRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopPolling();
        popupRef.current = null;
        setConnectingProvider(null);
        const updated = await refreshStatus();
        if (updated?.connected) {
          onNotify('Sesión OAuth conectada correctamente');
        }
      }, 500);
    } catch (err) {
      setConnectingProvider(null);
      setError(err instanceof Error ? err.message : 'Error al iniciar OAuth');
    }
  };

  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('No se pudo cerrar sesión');
      await refreshStatus();
      onNotify('Sesión OAuth cerrada');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cerrar sesión');
    }
  };

  const handleCopyCallback = () => {
    if (!callbackUrl) return;
    navigator.clipboard.writeText(callbackUrl);
    setCopiedUrl(true);
    onNotify('URL de callback copiada');
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  if (!isOpen) return null;

  const googleReady = Boolean(status?.configuredProviders.google);
  const githubReady = Boolean(status?.configuredProviders.github);

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="matrix-panel rounded-2xl p-6 w-full max-w-lg space-y-5">
        <div className="flex items-center justify-between border-b border-[#00ff41]/25 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#00ff41]" />
            <h3 className="font-bold text-base text-[#00ff41] font-display">
              OAuth 2.0 Manual — Xtudio asistem AIbot
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-emerald-200 hover:text-white p-1"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {status?.connected && status.user ? (
          <div className="bg-[#06180a] border border-[#00ff41]/40 rounded-xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {status.user.avatar ? (
                <img
                  src={status.user.avatar}
                  alt={status.user.name}
                  className="w-10 h-10 rounded-full border border-[#00ff41]/50 object-cover shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-[#00ff41]/15 border border-[#00ff41]/40 flex items-center justify-center shrink-0">
                  <UserCheck className="w-5 h-5 text-[#00ff41]" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">{status.user.name}</p>
                <p className="text-xs text-emerald-200/75 truncate">
                  {status.user.email || `Conectado vía ${status.provider === 'google' ? 'Google' : 'GitHub'}`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900/80 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center gap-1.5 shrink-0 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-emerald-100/80 leading-relaxed">
              Conecta tu cuenta mediante OAuth 2.0 manual usando tus credenciales configuradas en{' '}
              <span className="text-[#00ff41] font-semibold">Settings &gt; Secrets</span>.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleConnect('google')}
                disabled={connectingProvider !== null}
                className="px-4 py-2.5 rounded-xl bg-[#071a0b] hover:bg-[#0c2912] disabled:opacity-50 border border-[#00ff41]/35 text-xs font-semibold text-white flex items-center justify-between transition"
              >
                <span>
                  {connectingProvider === 'google' ? 'Conectando...' : 'Conectar con Google'}
                </span>
                <span className={`text-[10px] font-mono ${googleReady ? 'text-[#00ff41]' : 'text-amber-300'}`}>
                  {googleReady ? 'Listo' : 'Sin Secret'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleConnect('github')}
                disabled={connectingProvider !== null}
                className="px-4 py-2.5 rounded-xl bg-[#071a0b] hover:bg-[#0c2912] disabled:opacity-50 border border-[#00ff41]/35 text-xs font-semibold text-white flex items-center justify-between transition"
              >
                <span>
                  {connectingProvider === 'github' ? 'Conectando...' : 'Conectar con GitHub'}
                </span>
                <span className={`text-[10px] font-mono ${githubReady ? 'text-[#00ff41]' : 'text-amber-300'}`}>
                  {githubReady ? 'Listo' : 'Sin Secret'}
                </span>
              </button>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200 leading-relaxed"
          >
            {error}
          </div>
        )}

        <div className="bg-[#041207] border border-[#00ff41]/25 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#00ff41]">URL de Callback (Redirect URI)</span>
            <button
              type="button"
              onClick={handleCopyCallback}
              className="px-2.5 py-1 rounded-lg bg-[#071a0b] hover:bg-[#0c2912] border border-[#00ff41]/30 text-[11px] text-emerald-100 flex items-center gap-1 transition"
            >
              {copiedUrl ? <Check className="w-3 h-3 text-[#00ff41]" /> : <Copy className="w-3 h-3 text-[#00ff41]" />}
              <span>{copiedUrl ? 'Copiada' : 'Copiar'}</span>
            </button>
          </div>
          <code className="block w-full bg-[#020703] border border-[#00ff41]/20 rounded-lg px-3 py-2 text-[11px] font-mono text-emerald-100 break-all">
            {callbackUrl}
          </code>
          <p className="text-[11px] text-emerald-200/70 leading-relaxed">
            Registra esta URL en tu proveedor OAuth y define{' '}
            <span className="font-mono text-[#00ff41]">GOOGLE_CLIENT_ID</span> /{' '}
            <span className="font-mono text-[#00ff41]">GOOGLE_CLIENT_SECRET</span> (o{' '}
            <span className="font-mono text-[#00ff41]">GITHUB_CLIENT_ID</span> /{' '}
            <span className="font-mono text-[#00ff41]">GITHUB_CLIENT_SECRET</span>) en AI Studio.
          </p>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-[#00ff41] hover:bg-[#39ff14] text-[#020803] rounded-xl text-xs font-bold"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
