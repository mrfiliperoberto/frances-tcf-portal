import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, CheckCircle2, Loader2, NotebookPen, ShieldCheck, X, XCircle } from 'lucide-react';
import { compressImageFile } from '../../services/imageCompress';
import { submitStudyProof } from '../../services/studyProofFlow';
import { getGeminiApiKey } from '../../services/geminiService';

/**
 * Comprovação de uma etapa da trilha diária: foto do caderno (+ verificação pelo Gemini quando há
 * chave). Substitui a antiga confirmação "Sim, já anotei".
 */
export function StudyProofModal({ isOpen, pillar, topicHint = '', studyDay = null, onClose, onAccepted, onShowToast }) {
  const [compressed, setCompressed] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [status, setStatus] = useState('idle'); // idle | compressing | sending | rejected | error
  const [message, setMessage] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      setCompressed(null);
      setStatus('idle');
      setMessage('');
    }
  }, [isOpen, pillar?.id]);

  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl]);

  if (!isOpen || !pillar) return null;
  const hasKey = Boolean(getGeminiApiKey());
  const busy = status === 'compressing' || status === 'sending';

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setStatus('compressing');
    setMessage('');
    try {
      const result = await compressImageFile(file);
      setCompressed(result);
      setPreviewUrl(URL.createObjectURL(new Blob([result.buffer], { type: result.mimeType })));
      setStatus('idle');
    } catch (err) {
      setStatus('error');
      setMessage(err?.message || 'Não foi possível ler a foto.');
    }
  };

  const handleSubmit = async () => {
    if (!compressed || busy) return;
    setStatus('sending');
    setMessage('');
    try {
      const result = await submitStudyProof({ pillar: pillar.id, compressed, topicHint, studyDay });
      if (result.status === 'rejected') {
        setStatus('rejected');
        setMessage(result.aiVerdict?.feedback || 'A IA não encontrou anotações manuscritas nesta foto.');
        return;
      }
      if (onShowToast) {
        const verified = result.aiVerdict?.verified;
        onShowToast(
          verified ? `✅ ${pillar.title}: comprovado e verificado pela IA!` : `📓 ${pillar.title}: comprovado (foto não verificada pela IA).`,
          'success'
        );
      }
      onAccepted?.(result.progress, result);
      onClose?.();
    } catch (err) {
      setStatus('error');
      setMessage(err?.message || 'Não foi possível salvar a comprovação.');
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Comprovar ${pillar.title}`}>
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 12 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-zinc-950 border border-amber-500/40 p-6 sm:p-8 text-white shadow-2xl space-y-5"
        >
          <button type="button" onClick={onClose} disabled={busy} className="absolute top-5 right-5 p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-900 transition cursor-pointer" aria-label="Fechar">
            <X className="w-4 h-4" />
          </button>

          <div className="space-y-1.5 pr-8">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-amber-400">
              <NotebookPen className="w-3.5 h-3.5" /> Comprovação de estudo • {pillar.badge}
            </span>
            <h3 className="font-display font-bold text-xl sm:text-2xl">{pillar.title}</h3>
            <p className="text-xs text-zinc-400">
              Tema de hoje: <span className="text-zinc-200">{pillar.topicTitle}</span>
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-100 text-sm leading-relaxed">
            📓 Anote no caderno ({pillar.notebookSubject || 'sua matéria do dia'}) o que estudou nesta etapa e envie uma <strong>foto da página</strong>.
            {hasKey ? ' A IA confere se há anotações à mão e se o tema do dia aparece.' : ' Sem chave do Gemini, a foto é aceita sem verificação automática.'}
          </div>

          <input ref={inputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
          {previewUrl ? (
            <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className="block w-full rounded-2xl overflow-hidden border border-zinc-800 cursor-pointer" title="Trocar a foto">
              <img src={previewUrl} alt="Foto do caderno escolhida" className="w-full max-h-64 object-contain bg-black" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="w-full p-6 rounded-2xl border-2 border-dashed border-zinc-700 hover:border-amber-500/60 text-zinc-300 flex flex-col items-center gap-2 cursor-pointer transition"
            >
              {status === 'compressing' ? <Loader2 className="w-7 h-7 animate-spin" /> : <Camera className="w-7 h-7 text-amber-400" />}
              <span className="text-sm font-bold">{status === 'compressing' ? 'Preparando a foto…' : 'Tirar foto / escolher foto do caderno'}</span>
            </button>
          )}

          {status === 'rejected' && (
            <p className="flex items-start gap-2 text-sm text-red-300" role="alert">
              <XCircle className="w-4 h-4 shrink-0 mt-0.5" /> {message} Tente outra foto, mostrando a página escrita à mão.
            </p>
          )}
          {status === 'error' && (
            <p className="text-sm text-red-300" role="alert">⚠️ {message}</p>
          )}

          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-1">
            <button type="button" onClick={onClose} disabled={busy} className="w-full sm:w-auto px-5 py-3 rounded-2xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer">
              Ainda não
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!compressed || busy}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold uppercase tracking-wider shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {status === 'sending' ? <Loader2 className="w-4 h-4 animate-spin" /> : hasKey ? <ShieldCheck className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>{status === 'sending' ? (hasKey ? 'Verificando…' : 'Salvando…') : 'Enviar comprovação'}</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

export default StudyProofModal;
