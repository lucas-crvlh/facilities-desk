import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/api';

function DetalhesChamado() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [chamado, setChamado] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [assumindo, setAssumindo] = useState(false);
  const [resolvendo, setResolvendo] = useState(false);
  const [descricaoResolucao, setDescricaoResolucao] = useState('');
  const [fotoResolucao, setFotoResolucao] = useState(null);
  const carregado = useRef(false);

  useEffect(() => {
    if (carregado.current) return;
    carregado.current = true;
    carregarChamado();
  }, [id]);

  const carregarChamado = async () => {
    try {
      const [resChamados, resTimeline] = await Promise.all([
        api.get('/chamados/'),
        api.get(`/chamados/${id}/timeline`),
      ]);
      const chamadoEncontrado = resChamados.data.find(c => c.id === parseInt(id));
      setChamado(chamadoEncontrado);
      setTimeline(resTimeline.data.timeline);
    } catch {
      toast.error('Erro ao carregar chamado.');
    } finally {
      setLoading(false);
    }
  };

  const assumirChamado = async () => {
    setAssumindo(true);
    try {
      await api.patch(`/chamados/${id}/assumir`);
      toast.success('Chamado assumido com sucesso!');
      carregado.current = false;
      carregarChamado();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Erro ao assumir chamado.');
    } finally {
      setAssumindo(false);
    }
  };

  const resolverChamado = async () => {
    if (!descricaoResolucao.trim()) {
      toast.error('Informe a descrição da resolução.');
      return;
    }
    setResolvendo(true);
    try {
      const formData = new FormData();
      formData.append('descricao_resolucao', descricaoResolucao);
      if (fotoResolucao) {
        formData.append('foto_resolucao', fotoResolucao);
      }
      await api.patch(`/chamados/${id}/resolver`, formData);
      toast.success('Chamado resolvido com sucesso!');
      setDescricaoResolucao('');
      setFotoResolucao(null);
      carregado.current = false;
      carregarChamado();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Erro ao resolver chamado.');
    } finally {
      setResolvendo(false);
    }
  };

  const statusConfig = {
    aberto:       { cor: 'bg-red-100 text-red-700',       label: 'Aberto' },
    em_andamento: { cor: 'bg-orange-100 text-orange-700', label: 'Em Andamento' },
    aguardando:   { cor: 'bg-yellow-100 text-yellow-700', label: 'Aguardando' },
    resolvido:    { cor: 'bg-green-100 text-green-700',   label: 'Resolvido' },
    cancelado:    { cor: 'bg-gray-100 text-gray-600',     label: 'Cancelado' },
  };

  const prioridadeConfig = {
    critica: { cor: 'bg-red-100 text-red-700',       label: 'Crítica' },
    alta:    { cor: 'bg-orange-100 text-orange-700', label: 'Alta' },
    media:   { cor: 'bg-yellow-100 text-yellow-700', label: 'Média' },
    baixa:   { cor: 'bg-green-100 text-green-700',   label: 'Baixa' },
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-500">Carregando...</p>
    </div>
  );

  if (!chamado) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-red-500">Chamado não encontrado.</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-[#1a1a2e] text-white px-6 py-4 flex justify-between items-center">
        <div>
          <button onClick={() => navigate('/dashboard')} className="text-gray-300 hover:text-white text-sm mb-1 flex items-center gap-1">
            ← Voltar
          </button>
          <div className="flex items-center gap-3">
            <img src={require('../logo.png')} alt="Elus" className="w-7 h-7 rounded-lg" />
            <h1 className="text-lg font-bold">Chamado #{chamado.id}</h1>
          </div>
        </div>
        <div className="flex gap-2">
          <span className={`text-xs font-semibold px-3 py-1 rounded-full ${prioridadeConfig[chamado.prioridade]?.cor}`}>
            {prioridadeConfig[chamado.prioridade]?.label}
          </span>
          <span className={`text-xs font-semibold px-3 py-1 rounded-full ${statusConfig[chamado.status]?.cor}`}>
            {statusConfig[chamado.status]?.label}
          </span>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-xl font-bold text-[#1a1a2e] mb-4">{chamado.titulo}</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500">Solicitante</p>
              <p className="font-semibold">{chamado.nome_solicitante}</p>
            </div>
            <div>
              <p className="text-gray-500">Categoria</p>
              <p className="font-semibold capitalize">{chamado.categoria}</p>
            </div>
            <div>
              <p className="text-gray-500">Aberto em</p>
              <p className="font-semibold">{new Date(chamado.aberto_em).toLocaleString('pt-BR')}</p>
            </div>
            <div>
              <p className="text-gray-500">SLA</p>
              <p className={`font-semibold ${chamado.sla_vencido ? 'text-red-600' : 'text-green-600'}`}>
                {chamado.sla_horas}h {chamado.sla_vencido ? '⚠️ Vencido' : '✅ OK'}
              </p>
            </div>
          </div>
          {chamado.descricao && (
            <div className="mt-4">
              <p className="text-gray-500 text-sm">Descrição</p>
              <p className="text-sm mt-1 text-gray-700">{chamado.descricao}</p>
            </div>
          )}
        </div>

        {chamado.status === 'aberto' && (
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="font-bold text-[#1a1a2e] mb-3">Assumir Chamado</h3>
            <p className="text-sm text-gray-500 mb-4">
              Ao assumir, você se torna responsável por resolver este chamado.
            </p>
            <button
              onClick={assumirChamado}
              disabled={assumindo}
              className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-2.5 rounded-lg font-semibold text-sm transition disabled:opacity-60"
            >
              {assumindo ? 'Assumindo...' : 'Assumir Chamado'}
            </button>
          </div>
        )}

        {chamado.status === 'em_andamento' && (
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="font-bold text-[#1a1a2e] mb-3">Resolver Chamado</h3>
            <textarea
              value={descricaoResolucao}
              onChange={(e) => setDescricaoResolucao(e.target.value)}
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e] resize-none mb-3"
              placeholder="Descreva como o problema foi resolvido..."
            />
            <div className="mb-3">
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Foto da resolução (opcional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setFotoResolucao(e.target.files[0])}
                className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-[#1a1a2e] file:text-white hover:file:bg-[#2a2a4e]"
              />
              {fotoResolucao && (
                <p className="text-xs text-green-600 mt-1">✅ {fotoResolucao.name}</p>
              )}
            </div>
            <button
              onClick={resolverChamado}
              disabled={resolvendo}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-2.5 rounded-lg font-semibold text-sm transition disabled:opacity-60"
            >
              {resolvendo ? 'Resolvendo...' : 'Marcar como Resolvido'}
            </button>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="font-bold text-[#1a1a2e] mb-4">Timeline</h3>
          {timeline.length === 0 ? (
            <p className="text-gray-400 text-sm">Nenhum evento registrado.</p>
          ) : (
            <div className="space-y-3">
              {timeline.map((evento, i) => (
                <div key={i} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#1a1a2e] mt-1 flex-shrink-0" />
                    {i < timeline.length - 1 && <div className="w-0.5 bg-gray-200 flex-1 mt-1" />}
                  </div>
                  <div className="pb-3">
                    <p className="text-sm font-semibold text-[#1a1a2e] capitalize">{evento.acao}</p>
                    <p className="text-sm text-gray-600">{evento.descricao}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {new Date(evento.quando).toLocaleString('pt-BR')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DetalhesChamado;