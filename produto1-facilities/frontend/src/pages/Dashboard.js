import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api';

function Dashboard() {
  const navigate = useNavigate();
  const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');
  const [chamados, setChamados] = useState([]);
  const [ambientes, setAmbientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [filtroPrioridade, setFiltroPrioridade] = useState('todas');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => { carregarDados(); }, []);

  const carregarDados = async (pagina = 1) => {
    try {
      const [resChamados, resAmbientes] = await Promise.all([
        api.get(`/chamados/?page=${pagina}&size=10`),
        api.get('/ambientes/'),
      ]);
      setChamados(resChamados.data.items);
      setTotalPages(resChamados.data.pages);
      setCurrentPage(pagina);
      setAmbientes(resAmbientes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    navigate('/login');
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

  const chamadosFiltrados = chamados.filter(c => {
    const passaStatus = filtroStatus === 'todos' || c.status === filtroStatus;
    const passaPrioridade = filtroPrioridade === 'todas' || c.prioridade === filtroPrioridade;
    return passaStatus && passaPrioridade;
  });

  const slaVencidos = chamados.filter(c => c.sla_vencido).length;

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-500 text-lg">Carregando...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-[#1a1a2e] text-white px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <img src={require('../logo.png')} alt="Elus" className="w-8 h-8 rounded-lg" />
          <div>
            <h1 className="text-xl font-bold">Elus Facilities</h1>
            <p className="text-sm text-gray-300">
              Olá, {usuario.nome} · <span className="capitalize">{usuario.role}</span>
            </p>
          </div>
        </div>
        <button
          onClick={logout}
          className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-semibold transition"
        >
          Sair
        </button>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6">
        {slaVencidos > 0 && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 mb-4 flex justify-between items-center">
            <span className="font-semibold">⚠️ {slaVencidos} chamado(s) com SLA vencido</span>
            <button onClick={() => setFiltroStatus('aberto')} className="text-sm underline">
              Ver agora
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total', valor: chamados.length, onClick: () => setFiltroStatus('todos') },
            { label: 'Abertos', valor: chamados.filter(c => c.status === 'aberto').length, onClick: () => setFiltroStatus('aberto') },
            { label: 'Em Andamento', valor: chamados.filter(c => c.status === 'em_andamento').length, onClick: () => setFiltroStatus('em_andamento') },
            { label: 'Ambientes', valor: ambientes.length, onClick: () => navigate('/ambientes') },
          ].map((card) => (
            <div
              key={card.label}
              onClick={card.onClick}
              className="bg-white rounded-xl shadow-sm p-4 text-center cursor-pointer hover:shadow-md transition"
            >
              <p className="text-3xl font-bold text-[#1a1a2e]">{card.valor}</p>
              <p className="text-gray-500 text-sm mt-1">{card.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex flex-wrap justify-between items-center mb-4 gap-3">
            <h2 className="text-lg font-bold text-[#1a1a2e]">
              Chamados ({chamadosFiltrados.length})
            </h2>
            <div className="flex flex-wrap gap-2">
              <select
                value={filtroStatus}
                onChange={(e) => setFiltroStatus(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none"
              >
                <option value="todos">Todos os status</option>
                <option value="aberto">Aberto</option>
                <option value="em_andamento">Em Andamento</option>
                <option value="aguardando">Aguardando</option>
                <option value="resolvido">Resolvido</option>
                <option value="cancelado">Cancelado</option>
              </select>
              <select
                value={filtroPrioridade}
                onChange={(e) => setFiltroPrioridade(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none"
              >
                <option value="todas">Todas as prioridades</option>
                <option value="critica">Crítica</option>
                <option value="alta">Alta</option>
                <option value="media">Média</option>
                <option value="baixa">Baixa</option>
              </select>
              <button
                onClick={() => navigate('/relatorios')}
                className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-blue-700 transition"
              >
                Relatórios
              </button>
              <button
                onClick={() => navigate('/ambientes')}
                className="bg-[#1a1a2e] text-white px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-[#2a2a4e] transition"
              >
                Ambientes
              </button>
              <button onClick={() => carregarDados(currentPage)} className="text-sm text-blue-600 hover:underline">
                Atualizar
              </button>
            </div>
          </div>

          {chamadosFiltrados.length === 0 ? (
            <p className="text-center text-gray-400 py-8">Nenhum chamado encontrado.</p>
          ) : (
            <div className="space-y-3">
              {chamadosFiltrados.map((c) => (
                <div
                  key={c.id}
                  onClick={() => navigate(`/chamados/${c.id}`)}
                  className="border border-gray-100 rounded-lg p-4 hover:bg-gray-50 cursor-pointer transition"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-[#1a1a2e]">#{c.id} — {c.titulo}</p>
                      <p className="text-sm text-gray-500 mt-0.5">
                        {c.nome_solicitante} · {new Date(c.aberto_em).toLocaleString('pt-BR')}
                      </p>
                      {c.sla_vencido && (
                        <p className="text-red-600 text-xs font-semibold mt-1">⚠️ SLA Vencido</p>
                      )}
                    </div>
                    <div className="flex gap-2 flex-shrink-0 ml-2">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${prioridadeConfig[c.prioridade]?.cor}`}>
                        {prioridadeConfig[c.prioridade]?.label}
                      </span>
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusConfig[c.status]?.cor}`}>
                        {statusConfig[c.status]?.label}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-3 mt-4 pt-4 border-t border-gray-100">
              <button
                onClick={() => carregarDados(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg disabled:opacity-40 hover:bg-gray-50"
              >
                ← Anterior
              </button>
              <span className="text-sm text-gray-500">
                Página {currentPage} de {totalPages}
              </span>
              <button
                onClick={() => carregarDados(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg disabled:opacity-40 hover:bg-gray-50"
              >
                Próxima →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;