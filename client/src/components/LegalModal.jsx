import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, FileText, RefreshCw } from 'lucide-react';

export default function LegalModal({ isOpen, onClose, initialTab = 'privacy' }) {
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    if (isOpen && initialTab) {
      setTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Documentos Legais e LGPD"
    >
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-5 sm:p-7 max-h-[90vh] flex flex-col">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar janela"
          className="absolute top-4 right-4 p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
        >
          <X className="w-4 h-4" />
        </button>

        <h2 className="text-lg sm:text-xl font-black text-white mb-4">
          Transparência, Privacidade & Termos
        </h2>

        <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setTab('privacy')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
              tab === 'privacy' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" /> Privacidade (LGPD)
          </button>
          <button
            type="button"
            onClick={() => setTab('terms')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
              tab === 'terms' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Termos de Uso
          </button>
          <button
            type="button"
            onClick={() => setTab('refund')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
              tab === 'refund' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reembolso & Planos
          </button>
        </div>

        <div className="overflow-y-auto pr-1 space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
          {tab === 'privacy' && (
            <>
              <p>
                <strong>1. Coleta Mínima de Dados (LGPD — Lei nº 13.709/2018):</strong> O aplicativo <strong>DesbravaPontos</strong> coleta apenas os dados estritamente necessários para o funcionamento das atividades do Clube de Desbravadores: nome de exibição, e-mail de acesso, unidade vinculada, foto de perfil opcional e histórico de pontuações e lances virtuais.
              </p>
              <p>
                <strong>2. Zero Rastreamento e Zero Venda de Dados:</strong> Não utilizamos scripts de rastreamento publicitário, não exibimos anúncios e não compartilhamos nem vendemos dados pessoais a terceiros.
              </p>
              <p>
                <strong>3. Armazenamento Local Essencial:</strong> Utilizamos apenas o armazenamento local do navegador (<code>localStorage</code>) para manter sua sessão autenticada com segurança. Não utilizamos cookies de marketing.
              </p>
              <p>
                <strong>4. Isolamento e Privacidade entre Clubes:</strong> Cada clube possui ambiente isolado. Participantes não têm acesso ao e-mail de outros membros; apenas a diretoria autorizada do respectivo clube gerencia os cadastros.
              </p>
              <p>
                <strong>5. Exclusão e Direitos do Titular:</strong> Você pode atualizar seu nome/foto no perfil ou solicitar a exclusão da sua conta e dos seus dados pessoais diretamente à diretoria do seu clube ou ao suporte oficial pelo WhatsApp <strong>(92) 99402-0715</strong>.
              </p>
            </>
          )}

          {tab === 'terms' && (
            <>
              <p>
                <strong>1. Objeto:</strong> O DesbravaPontos é uma plataforma de gestão de pontuações, rankings de unidades e leilões virtuais recreativos voltada a Clubes de Desbravadores. Os pontos não possuem valor monetário real.
              </p>
              <p>
                <strong>2. Responsabilidade do Clube:</strong> A diretoria de cada clube é responsável pelos códigos de convite, pela aprovação/gestão dos seus membros (inclusive autorização dos pais/responsáveis quando aplicável a menores de idade) e pelos prêmios físicos ou simbólicos oferecidos nos leilões internos.
              </p>
              <p>
                <strong>3. Uso Adequado:</strong> É proibido tentar acessar dados de outros clubes, automatizar lances ou explorar falhas técnicas. Contas que violem estas regras poderão ser suspensas.
              </p>
            </>
          )}

          {tab === 'refund' && (
            <>
              <p>
                <strong>1. Período de Teste Gratuito:</strong> Todo novo clube cadastrado recebe <strong>7 dias grátis</strong> sem compromisso para testar todas as funcionalidades antes de realizar qualquer pagamento.
              </p>
              <p>
                <strong>2. Planos Mensais:</strong> Os valores variam conforme o porte do clube (Pequeno até 20 membros: R$ 30/mês; Médio 21–59 membros: R$ 50/mês; Grande 60+ membros: R$ 70/mês), sem fidelidade ou multa de cancelamento.
              </p>
              <p>
                <strong>3. Política de Reembolso:</strong> Caso o clube contrate uma assinatura e desista em até <strong>7 dias corridos</strong> após o primeiro pagamento (Art. 49 do Código de Defesa do Consumidor), ou em caso de pagamento duplicado/indevido, o reembolso integral via Pix pode ser solicitado pelo WhatsApp <strong>(92) 99402-0715</strong> com o comprovante.
              </p>
            </>
          )}
        </div>

        <div className="pt-4 mt-4 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
