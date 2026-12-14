import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, PhoneCall, MessageSquareCode } from 'lucide-react';

export const XAIBOT_PICKUP_VIDEO = '/assets/aistudio/Video_corto_agarrando_el_celular_para_contestar_390aa9e1.mp4';
export const XAIBOT_REPLY_VIDEO = '/assets/aistudio/Video_contestando_mensajes_en_el_celular_5d467238.mp4';

interface XAIBotAvatarProps {
  isGenerating?: boolean;
  lastReplyText?: string;
  variant?: 'card' | 'mini';
}

export const XAIBotAvatar: React.FC<XAIBotAvatarProps> = ({
  isGenerating = false,
  lastReplyText,
  variant = 'card',
}) => {
  const [activeClip, setActiveClip] = useState<'pickup' | 'reply'>('pickup');
  const [isMuted, setIsMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (isGenerating) {
      setActiveClip('pickup');
      const timer = setTimeout(() => {
        setActiveClip('reply');
      }, 4000);
      return () => clearTimeout(timer);
    } else if (lastReplyText) {
      setActiveClip('reply');
    }
  }, [isGenerating, lastReplyText]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
      videoRef.current.play().catch(() => {});
    }
  }, [activeClip, isMuted]);

  const videoSrc = activeClip === 'pickup' ? XAIBOT_PICKUP_VIDEO : XAIBOT_REPLY_VIDEO;

  if (variant === 'mini') {
    return (
      <div className="w-8 h-8 rounded-full overflow-hidden border border-[#00ff41]/70 shadow-[0_0_10px_rgba(0,255,65,0.35)] shrink-0 bg-[#041007]">
        <video
          src={XAIBOT_REPLY_VIDEO}
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="matrix-panel rounded-2xl overflow-hidden flex flex-col w-full">
      <div className="px-3.5 py-2.5 border-b border-[#00ff41]/25 flex items-center justify-between gap-2 bg-[#041207]/90">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-[#00ff41] tracking-wide font-display truncate">
            XAIbot
          </span>
          <span className="text-[11px] text-[#9ef7b8]/80 truncate">
            {isGenerating ? 'Contestando código...' : 'Asistente lista'}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setActiveClip('pickup')}
            title="Modo llamada (Agarrando celular)"
            className={`p-1.5 rounded-lg text-xs transition ${
              activeClip === 'pickup'
                ? 'bg-[#00ff41]/20 text-[#00ff41] border border-[#00ff41]/40'
                : 'text-emerald-200/60 hover:text-[#00ff41] hover:bg-[#00ff41]/10'
            }`}
          >
            <PhoneCall className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setActiveClip('reply')}
            title="Modo mensajes (Respondiendo)"
            className={`p-1.5 rounded-lg text-xs transition ${
              activeClip === 'reply'
                ? 'bg-[#00ff41]/20 text-[#00ff41] border border-[#00ff41]/40'
                : 'text-emerald-200/60 hover:text-[#00ff41] hover:bg-[#00ff41]/10'
            }`}
          >
            <MessageSquareCode className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            title={isMuted ? 'Activar voz de XAIbot' : 'Silenciar voz'}
            className="p-1.5 rounded-lg text-xs text-emerald-200/80 hover:text-[#00ff41] hover:bg-[#00ff41]/10 transition"
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#00ff41]" />}
          </button>
        </div>
      </div>

      <div className="relative aspect-square w-full bg-[#020804] overflow-hidden">
        <video
          ref={videoRef}
          key={videoSrc}
          src={videoSrc}
          autoPlay
          loop
          muted={isMuted}
          playsInline
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-3">
          <p className="text-xs text-emerald-100 leading-snug line-clamp-2">
            {isGenerating
              ? '“¡Hola! Sí, te escucho. Dame un minuto, ya te respondo con el código…”'
              : lastReplyText || '“Envíame tu código o idea y lo construyo al instante.”'}
          </p>
        </div>
      </div>
    </div>
  );
};
