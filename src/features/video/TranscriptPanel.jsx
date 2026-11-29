import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Captions, Eye, EyeOff, Loader2, Plus, RefreshCw, Sparkles, Volume2 } from 'lucide-react';
import { getGeminiApiKey, transcribeYouTubeVideo } from '../../services/geminiService';
import { getTranscript, saveTranscript, findActiveSegment, formatTimestamp } from '../../services/videoTranscripts';
import { extractYouTubeId } from '../../services/youtubeConfig';
import { playFrench } from '../../services/ttsService';

/**
 * Painel lateral de transcrição sincronizada com o vídeo.
 * - "Gerar transcrição": o Gemini transcreve a fala do vídeo (uma vez; fica salva no aparelho).
 * - O trecho falado agora fica destacado; clicar num trecho pula o vídeo para aquele momento.
 * - Francês por padrão; o português aparece ao clicar no olho (ou em "Revelar tudo").
 */
export function TranscriptPanel({ videoUrl, currentTime = 0, onSeek, onAddCard, onShowToast, className = '', initialTranscript = null }) {
  const videoId = extractYouTubeId(videoUrl);
  // initialTranscript: usado em testes/SSR; no app a transcrição vem do IndexedDB
  const [transcript, setTranscript] = useState(initialTranscript);
  const [status, setStatus] = useState('idle'); // idle | loading | generating | error
  const [error, setError] = useState('');
  const [revealAll, setRevealAll] = useState(false);
  const [revealed, setRevealed] = useState(() => new Set());
  const [follow, setFollow] = useState(true);
  const listRef = useRef(null);
  const rowRefs = useRef([]);

  useEffect(() => {
    let cancelled = false;
    setTranscript(null);
    setRevealed(new Set());
    setError('');
    if (!videoId) return undefined;
    setStatus('loading');
    getTranscript(videoId)
      .then((saved) => {
        if (!cancelled) {
          setTranscript(saved);
          setStatus('idle');
        }
      })
      .catch(() => !cancelled && setStatus('idle'));
    return () => {
      cancelled = true;
    };
  }, [videoId]);

  const segments = transcript?.segments || [];
  const activeIndex = useMemo(() => findActiveSegment(segments, currentTime), [segments, currentTime]);

  // Acompanha o vídeo rolando só a lista (nunca a página inteira)
  useEffect(() => {
    if (!follow || activeIndex < 0) return;
    const list = listRef.current;
    const row = rowRefs.current[activeIndex];
    if (!list || !row) return;
    const top = row.offsetTop - list.offsetTop;
    if (top < list.scrollTop || top > list.scrollTop + list.clientHeight - row.clientHeight) {
      list.scrollTo({ top: Math.max(0, top - list.clientHeight / 3), behavior: 'smooth' });
    }
  }, [activeIndex, follow]);

  const generate = useCallback(async () => {
    if (!videoId) return;
    setStatus('generating');
    setError('');
    try {
      const { segments: rows, truncated } = await transcribeYouTubeVideo({ videoUrl: `https://www.youtube.com/watch?v=${videoId}` });
      const saved = await saveTranscript(videoId, { segments: rows });
      setTranscript(saved);
      setStatus('idle');
      if (onShowToast) {
        onShowToast(
          truncated
            ? `Transcrição gerada (${rows.length} trechos), mas o vídeo é longo e o final pode ter ficado de fora.`
            : `📝 Transcrição gerada: ${rows.length} trechos.`,
          truncated ? 'error' : 'success'
        );
      }
    } catch (err) {
      setStatus('error');
      setError(err?.message || 'Não foi possível gerar a transcrição.');
    }
  }, [videoId, onShowToast]);

  const toggleReveal = (index) =>
    setRevealed((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });

  const hasKey = Boolean(getGeminiApiKey());

  return (
    <aside className={`rounded-2xl bg-zinc-900/90 border border-zinc-800 text-zinc-100 flex flex-col min-h-[18rem] xl:max-h-[32rem] ${className}`} aria-label="Transcrição do vídeo">
      <div className="p-3 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-400">
          <Captions className="w-4 h-4" /> Transcrição
        </span>
        {segments.length > 0 && (
          <span className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRevealAll((v) => !v)}
              aria-pressed={revealAll}
              className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${revealAll ? 'bg-emerald-600 text-white' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}`}
              title="Mostrar a tradução em português de todos os trechos"
            >
              {revealAll ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />} PT
            </button>
            <button
              type="button"
              onClick={() => setFollow((v) => !v)}
              aria-pressed={follow}
              className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${follow ? 'bg-red-700 text-white' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}`}
              title="Rolar a transcrição junto com o vídeo"
            >
              Seguir vídeo
            </button>
          </span>
        )}
      </div>

      {status === 'loading' && <p className="p-4 text-xs text-zinc-400">Carregando…</p>}

      {status !== 'loading' && segments.length === 0 && (
        <div className="p-4 space-y-3 text-sm text-zinc-300">
          <p>
            Gere a transcrição deste vídeo: o Gemini escuta a fala e devolve o texto em francês, com tradução em português para revelar quando quiser. Fica salva neste aparelho.
          </p>
          <button
            type="button"
            onClick={generate}
            disabled={!hasKey || status === 'generating' || !videoId}
            className="w-full px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-red-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {status === 'generating' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {status === 'generating' ? 'Transcrevendo… (pode levar até 1 min)' : 'Gerar transcrição'}
          </button>
          {!hasKey && <p className="text-xs text-amber-400">Configure sua chave do Gemini em ⚙️ Configurações para usar a transcrição.</p>}
          <p className="text-[11px] text-zinc-500">Enquanto isso, as legendas automáticas do YouTube em francês já aparecem no próprio vídeo (botão CC).</p>
        </div>
      )}

      {status === 'error' && (
        <div className="px-4 pb-3 space-y-2">
          <p className="text-xs text-red-400">⚠️ {error}</p>
          <button type="button" onClick={generate} className="text-xs font-bold text-amber-400 underline cursor-pointer">
            Tentar de novo
          </button>
        </div>
      )}

      {segments.length > 0 && (
        <>
          <ol ref={listRef} className="flex-1 overflow-y-auto p-2 space-y-1">
            {segments.map((segment, index) => {
              const isActive = index === activeIndex;
              const showPt = revealAll || revealed.has(index);
              return (
                <li
                  key={`${segment.start}-${index}`}
                  ref={(el) => {
                    rowRefs.current[index] = el;
                  }}
                  className={`group rounded-xl px-2.5 py-2 transition ${isActive ? 'bg-red-700/30 ring-1 ring-red-600/60' : 'hover:bg-zinc-800/70'}`}
                  aria-current={isActive ? 'true' : undefined}
                >
                  <div className="flex items-start gap-2">
                    <button
                      type="button"
                      onClick={() => onSeek?.(segment.start)}
                      className="shrink-0 mt-0.5 text-[10px] font-mono font-bold text-amber-400 hover:text-amber-300 cursor-pointer"
                      title="Ir para este momento do vídeo"
                    >
                      {formatTimestamp(segment.start)}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSeek?.(segment.start)}
                      className={`flex-1 text-left text-sm leading-snug cursor-pointer ${isActive ? 'text-white font-semibold' : 'text-zinc-200'}`}
                    >
                      {segment.fr}
                    </button>
                    <span className="shrink-0 flex items-center gap-0.5 opacity-70 group-hover:opacity-100">
                      {segment.pt && (
                        <button
                          type="button"
                          onClick={() => toggleReveal(index)}
                          className="p-1 rounded-md hover:bg-zinc-700 cursor-pointer"
                          aria-label={showPt ? 'Esconder tradução' : 'Revelar tradução em português'}
                          title={showPt ? 'Esconder tradução' : 'Revelar tradução'}
                        >
                          {showPt ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => playFrench(segment.fr, { rate: 0.85 }).catch(() => {})}
                        className="p-1 rounded-md hover:bg-zinc-700 cursor-pointer"
                        aria-label="Ouvir este trecho devagar"
                        title="Ouvir devagar"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      {onAddCard && (
                        <button
                          type="button"
                          onClick={() => {
                            onAddCard({ front: segment.fr, back: segment.pt || '', context: 'Transcrição de vídeo', category: 'Vídeos' });
                          }}
                          className="p-1 rounded-md hover:bg-zinc-700 cursor-pointer"
                          aria-label="Salvar no Deck SM-2"
                          title="Salvar no Deck SM-2"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </span>
                  </div>
                  {showPt && segment.pt && <p className="mt-1 ml-9 text-xs text-emerald-400">{segment.pt}</p>}
                </li>
              );
            })}
          </ol>
          <div className="p-2 border-t border-zinc-800 flex items-center justify-between gap-2 text-[10px] text-zinc-500">
            <span>Gerada pelo Gemini • horários aproximados</span>
            <button
              type="button"
              onClick={() => {
                if (typeof window === 'undefined' || window.confirm('Gerar a transcrição de novo? A atual será substituída.')) generate();
              }}
              disabled={status === 'generating'}
              className="flex items-center gap-1 font-bold text-zinc-400 hover:text-zinc-200 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${status === 'generating' ? 'animate-spin' : ''}`} /> Refazer
            </button>
          </div>
        </>
      )}
    </aside>
  );
}

export default TranscriptPanel;
