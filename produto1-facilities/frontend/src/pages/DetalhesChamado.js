import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/api';

function DetalhesChamado() {
  const { id }    = useParams();
  const navigate  = useNavigate();
  const usuario   = JSON.parse(localStorage.getItem('usuario') || '{}');

  const [chamado, setChamado]     = useState(null);
  const [loading, setLoading]     = useState(true);
  const [erro, setErro]           = useState('');
  const [acao, setAcao]           = useState('');   // loading state por ação

  // Triagem
  const [categoria, setCategoria]   = useState('outro');
  const [prioridade, setPrioridade] = useState('media');

  // Resolução
  const [descResolucao, setDescResolucao] = useState('');
  const [fotosResolucao, setFotosResolucao] = useState([]);

  // Justificativa de atraso
  const [justificativa, setJustificativa] = useState('');
  const [novoPrazo, setNovoPrazo]         = useState('');

  // Checklist dinâmico
  const [novoItem, setNovoItem] = useState('');

  useEffect(() => { carregarChamado(); }, [id]);

  const carregarChamado = async () => {
    try {
      const res = await api.get(`/chamados/${id}`);
      setChamado(res.data);
    } catch {
      setErro('Chamado não encontrado.');
    } finally {
      setLoading(false);
    }
  };

  const executar = async (fn, nomeAcao) => {
    setAcao(nomeAcao);
    setErro('');
    try {
      await fn();
      await carregarChamado();
    } catch (e) {
      setErro(e.response?.data?.detail || 'Erro ao executar ação.');
    } finally {
      setAcao('');
    }
  };

  const handleTriar = () => executar(async () => {
    const form = new FormData();
    form.append('categoria', categoria);
    form.append('prioridade', prioridade);
    form.append('tecnico_id', usuario.id);
    await api.patch(`/chamados/${id}/triar`, form);
  }, 'triar');

  const handleAssumir = () => executar(async () => {
    await api.patch(`/chamados/${id}/assumir`);
  }, 'assumir');

  const handleConcluirItem = (itemId) => executar(async () => {
    await api.patch(`/chamados/${id}/checklist/${itemId}`);
  }, `item-${itemId}`);

  const handleAdicionarItem = () => executar(async () => {
    if (!novoItem.trim()) return;
    const form = new FormData();
    form.append('descricao', novoItem.trim());
    await api.post(`/chamados/${id}/checklist`, form);
    setNovoItem('');
  }, 'add-item');

  const handleRemoverItem = (itemId) => executar(async () => {
    await api.delete(`/chamados/${id}/checklist/${itemId}`);
  }, `del-${itemId}`);

  const handleResolver = () => executar(async () => {
    if (!descResolucao.trim()) {
      throw { response: { data: { detail: 'Descreva o que foi feito.' } } };
    }
    const form = new FormData();
    form.append('descricao_resolucao', descResolucao);
    fotosResolucao.forEach((foto) => form.append('foto_resolucao', foto));
    await api.patch(`/chamados/${id}/resolver`, form);
  }, 'resolver');

  const handleFotosResolucao = (e) => {
    const arquivos = Array.from(e.target.files || []).slice(0, 5);
    setFotosResolucao(arquivos);
  };

  const handleJustificar = () => executar(async () => {
    if (!justificativa.trim() || !novoPrazo) {
      throw { response: { data: { detail: 'Preencha justificativa e novo prazo.' } } };
    }
    const form = new FormData();
    form.append('justificativa', justificativa);
    form.append('novo_prazo', novoPrazo);
    await api.patch(`/chamados/${id}/justificar-atraso`, form);
  }, 'justificar');

  // ── Configurações visuais ────────────────────────────────────────
  const statusConfig = {
    aberto:       { cor: 'bg-blue-100 text-blue-700',     label: 'Aberto',        emoji: '📋' },
    triagem:      { cor: 'bg-purple-100 text-purple-700', label: 'Triagem',       emoji: '🔍' },
    em_andamento: { cor: 'bg-orange-100 text-orange-700', label: 'Em Andamento',  emoji: '🔧' },
    aguardando:   { cor: 'bg-yellow-100 text-yellow-700', label: 'Aguardando',    emoji: '⏳' },
    atrasado:     { cor: 'bg-red-100 text-red-700',       label: 'Atrasado',      emoji: '🚨' },
    resolvido:    { cor: 'bg-green-100 text-green-700',   label: 'Resolvido',     emoji: '✅' },
    cancelado:    { cor: 'bg-gray-100 text-gray-600',     label: 'Cancelado',     emoji: '❌' },
  };

  const prioridadeConfig = {
    critica: { cor: 'bg-red-100 text-red-700',       label: 'Crítica' },
    alta:    { cor: 'bg-orange-100 text-orange-700', label: 'Alta' },
    media:   { cor: 'bg-yellow-100 text-yellow-700', label: 'Média' },
    baixa:   { cor: 'bg-green-100 text-green-700',   label: 'Baixa' },
  };

  const itensOk       = chamado?.checklist_items?.filter(i => i.concluido).length || 0;
  const itensTotais   = chamado?.checklist_items?.length || 0;
  const checklistOk   = itensTotais > 0 && itensOk === itensTotais;
  const podeResolver  = chamado?.status === 'em_andamento' && checklistOk;
  const anexosAbertura = chamado?.anexos?.filter((anexo) => anexo.origem === 'abertura') || [];

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-500">Carregando...</p>
    </div>
  );

  if (erro && !chamado) return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow p-8 text-center max-w-sm w-full">
        <p className="text-4xl mb-4">❌</p>
        <p className="text-red-600 font-semibold">{erro}</p>
        <button onClick={() => navigate('/dashboard')} className="mt-4 text-blue-600 text-sm underline">
          Voltar
        </button>
      </div>
    </div>
  );

  const st = statusConfig[chamado.status] || { cor: 'bg-gray-100 text-gray-600', label: chamado.status, emoji: '•' };

  return (
    <div className="min-h-screen bg-gray-100">

      {/* Header */}
      <div className="bg-[#1a1a2e] text-white px-4 py-4 flex items-center gap-3">
        <button onClick={() => navigate('/dashboard')} className="text-white text-xl">←</button>
        <div className="flex-1">
          <p className="text-xs text-gray-400">Chamado #{chamado.id}</p>
          <h1 className="font-bold text-base leading-tight">{chamado.titulo}</h1>
        </div>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${st.cor}`}>
          {st.emoji} {st.label}
        </span>
      </div>

      <div className="px-4 py-4 space-y-4 max-w-2xl mx-auto">

        {/* Erro global */}
        {erro && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
            {erro}
          </div>
        )}

        {/* Info do chamado */}
        <div className="bg-white rounded-2xl shadow-sm p-4 space-y-3">
          <div className="flex gap-2 flex-wrap">
            {chamado.prioridade && (
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${prioridadeConfig[chamado.prioridade]?.cor}`}>
                {prioridadeConfig[chamado.prioridade]?.label}
              </span>
            )}
            {!chamado.prioridade && (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-gray-100 text-gray-500">
                Sem triagem
              </span>
            )}
            {chamado.sla_horas && (
              <span className="text-xs px-2.5 py-1 rounded-full bg-gray-100 text-gray-600">
                SLA {chamado.sla_horas}h
              </span>
            )}
          </div>

          {chamado.descricao && (
            <p className="text-sm text-gray-600">{chamado.descricao}</p>
          )}

          <div className="text-xs text-gray-400 space-y-1">
            <p>Solicitante: <span className="text-gray-600 font-medium">{chamado.nome_solicitante}</span></p>
            <p>Aberto em: <span className="text-gray-600">{new Date(chamado.aberto_em).toLocaleString('pt-BR')}</span></p>
            {chamado.sla_vence_em && (
              <p>SLA vence: <span className={chamado.sla_vencido ? 'text-red-600 font-semibold' : 'text-gray-600'}>
                {new Date(chamado.sla_vence_em).toLocaleString('pt-BR')}
                {chamado.sla_vencido && ' ⚠️'}
              </span></p>
            )}
          </div>

          {chamado.foto_abertura_url && anexosAbertura.length === 0 && (
            <img
              src={chamado.foto_abertura_url}
              alt="Foto de abertura"
              className="w-full rounded-xl object-cover max-h-48"
            />
          )}

          {anexosAbertura.length > 0 && (
            <div className="border-t border-gray-100 pt-3">
              <p className="text-xs font-semibold text-gray-500 mb-2">Anexos do chamado</p>
              <div className="space-y-2">
                {anexosAbertura.map((anexo) => (
                  <a
                    key={anexo.id}
                    href={anexo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <span className="truncate">{anexo.nome_original || anexo.filename}</span>
                    <span className="shrink-0 text-xs font-semibold text-blue-600">Abrir</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── TRIAGEM — visível quando status = aberto ── */}
        {chamado.status === 'aberto' && (
          <div className="bg-white rounded-2xl shadow-sm p-4">
            <h2 className="font-bold text-[#1a1a2e] mb-3">🔍 Fazer Triagem</h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Categoria</label>
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
                >
                  <option value="eletrica">Elétrica</option>
                  <option value="hidraulica">Hidráulica</option>
                  <option value="climatizacao">Climatização</option>
                  <option value="mobiliario">Mobiliário</option>
                  <option value="estrutural">Estrutural</option>
                  <option value="seguranca">Segurança</option>
                  <option value="outro">Outro</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Prioridade</label>
                <select
                  value={prioridade}
                  onChange={(e) => setPrioridade(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
                >
                  <option value="baixa">Baixa — 72h</option>
                  <option value="media">Média — 24h</option>
                  <option value="alta">Alta — 8h</option>
                  <option value="critica">Crítica — 2h</option>
                </select>
              </div>
              <button
                onClick={handleTriar}
                disabled={acao === 'triar'}
                className="w-full bg-purple-600 text-white py-3 rounded-xl font-semibold hover:bg-purple-700 transition disabled:opacity-60"
              >
                {acao === 'triar' ? 'Triando...' : 'Confirmar Triagem'}
              </button>
            </div>
          </div>
        )}

        {/* ── ASSUMIR — visível quando status = triagem ── */}
        {chamado.status === 'triagem' && (
          <div className="bg-white rounded-2xl shadow-sm p-4">
            <h2 className="font-bold text-[#1a1a2e] mb-1">🔧 Assumir Chamado</h2>
            <p className="text-sm text-gray-500 mb-3">
              Ao assumir, você se torna o responsável por este chamado.
            </p>
            <button
              onClick={handleAssumir}
              disabled={acao === 'assumir'}
              className="w-full bg-[#1a1a2e] text-white py-3 rounded-xl font-semibold hover:bg-[#2a2a4e] transition disabled:opacity-60"
            >
              {acao === 'assumir' ? 'Assumindo...' : 'Assumir Chamado'}
            </button>
          </div>
        )}

        {/* ── JUSTIFICAR ATRASO — visível quando status = atrasado ── */}
        {chamado.status === 'atrasado' && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
            <h2 className="font-bold text-red-700 mb-1">🚨 Chamado Atrasado</h2>
            <p className="text-sm text-red-600 mb-3">
              O SLA venceu. Justifique o atraso e defina um novo prazo para continuar.
            </p>
            <div className="space-y-3">
              <textarea
                value={justificativa}
                onChange={(e) => setJustificativa(e.target.value)}
                rows={3}
                placeholder="Ex: Aguardando chegada de peça de reposição..."
                className="w-full border border-red-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-red-400 resize-none bg-white"
              />
              <div>
                <label className="text-xs font-semibold text-red-600 mb-1 block">Novo prazo</label>
                <input
                  type="datetime-local"
                  value={novoPrazo}
                  onChange={(e) => setNovoPrazo(e.target.value)}
                  className="w-full border border-red-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-red-400 bg-white"
                />
              </div>
              <button
                onClick={handleJustificar}
                disabled={acao === 'justificar'}
                className="w-full bg-red-600 text-white py-3 rounded-xl font-semibold hover:bg-red-700 transition disabled:opacity-60"
              >
                {acao === 'justificar' ? 'Salvando...' : 'Justificar e Retomar'}
              </button>
            </div>
          </div>
        )}

        {/* ── CHECKLIST — visível quando em_andamento ou triagem ── */}
        {(chamado.status === 'em_andamento' || chamado.status === 'triagem') && itensTotais > 0 && (
          <div className="bg-white rounded-2xl shadow-sm p-4">
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-bold text-[#1a1a2e]">
                ✅ Checklist ({itensOk}/{itensTotais})
              </h2>
              {itensTotais > 0 && (
                <div className="w-24 bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-500 h-2 rounded-full transition-all"
                    style={{ width: `${(itensOk / itensTotais) * 100}%` }}
                  />
                </div>
              )}
            </div>

            <div className="space-y-2">
              {chamado.checklist_items.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <button
                    onClick={() => !item.concluido && handleConcluirItem(item.id)}
                    disabled={item.concluido || acao === `item-${item.id}`}
                    className={`w-6 h-6 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition
                      ${item.concluido
                        ? 'bg-green-500 border-green-500 text-white'
                        : 'border-gray-300 hover:border-green-400'
                      }`}
                  >
                    {item.concluido && '✓'}
                  </button>
                  <span className={`text-sm flex-1 ${item.concluido ? 'line-through text-gray-400' : 'text-gray-700'}`}>
                    {item.descricao}
                  </span>
                  {item.criado_por === 'tecnico' && !item.concluido && (
                    <button
                      onClick={() => handleRemoverItem(item.id)}
                      disabled={acao === `del-${item.id}`}
                      className="text-gray-300 hover:text-red-400 text-xs px-1"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Adicionar item */}
            {chamado.status === 'em_andamento' && (
              <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
                <input
                  value={novoItem}
                  onChange={(e) => setNovoItem(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAdicionarItem()}
                  placeholder="Adicionar item..."
                  className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[#1a1a2e]"
                />
                <button
                  onClick={handleAdicionarItem}
                  disabled={acao === 'add-item' || !novoItem.trim()}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-2 rounded-lg text-sm font-semibold disabled:opacity-40 transition"
                >
                  +
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── RESOLVER — visível quando em_andamento ── */}
        {chamado.status === 'em_andamento' && (
          <div className={`rounded-2xl p-4 ${podeResolver ? 'bg-white shadow-sm' : 'bg-gray-50 border border-gray-200'}`}>
            <h2 className={`font-bold mb-1 ${podeResolver ? 'text-[#1a1a2e]' : 'text-gray-400'}`}>
              🏁 Resolver Chamado
            </h2>
            {!checklistOk && itensTotais > 0 && (
              <p className="text-xs text-gray-400 mb-3">
                Conclua todos os itens do checklist antes de resolver.
              </p>
            )}
            {(checklistOk || itensTotais === 0) && (
              <div className="space-y-3">
                <textarea
                  value={descResolucao}
                  onChange={(e) => setDescResolucao(e.target.value)}
                  rows={3}
                  placeholder="Descreva o que foi feito para resolver o problema..."
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-green-400 resize-none"
                />
                <div>
                  <label className="text-xs font-semibold text-gray-600 mb-1 block">
                    Fotos de evidência (opcional, até 5)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    multiple
                    onChange={handleFotosResolucao}
                    className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-gray-100 file:text-gray-700 file:font-semibold"
                  />
                  {fotosResolucao.length > 0 && (
                    <div className="text-xs text-green-600 mt-1 space-y-0.5">
                      {fotosResolucao.map((foto) => (
                        <p key={`${foto.name}-${foto.lastModified}`}>📎 {foto.name}</p>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  onClick={handleResolver}
                  disabled={acao === 'resolver' || !descResolucao.trim()}
                  className="w-full bg-green-600 text-white py-4 rounded-xl font-semibold text-base hover:bg-green-700 transition disabled:opacity-60"
                >
                  {acao === 'resolver' ? 'Resolvendo...' : 'Fechar Chamado ✓'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── CHAMADO RESOLVIDO ── */}
        {chamado.status === 'resolvido' && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-4">
            <h2 className="font-bold text-green-700 mb-2">✅ Chamado Resolvido</h2>
            {chamado.descricao_resolucao && (
              <p className="text-sm text-green-600">{chamado.descricao_resolucao}</p>
            )}
            {chamado.resolvido_em && (
              <p className="text-xs text-green-500 mt-2">
                Resolvido em {new Date(chamado.resolvido_em).toLocaleString('pt-BR')}
              </p>
            )}
          </div>
        )}

      </div>
    </div>
  );
}

export default DetalhesChamado;
