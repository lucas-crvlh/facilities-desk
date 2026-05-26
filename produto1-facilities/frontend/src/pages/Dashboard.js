import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api';

function Dashboard() {
  const navigate = useNavigate();
  const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');
  const [chamados, setChamados] = useState([]);
  const [ambientes, setAmbientes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { carregarDados(); }, []);

  const carregarDados = async () => {
    try {
      const [resChamados, resAmbientes] = await Promise.all([
        api.get('/chamados/'),
        api.get('/ambientes/'),
      ]);
      setChamados(resChamados.data);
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
    aberto:       { cor: 'bg-red-100 text-red-700',    label: 'Aberto' },
    em_andamento: { cor: 'bg-orange-100 text-orange-700', label: 'Em Andamento' },
    aguardando:   { cor: 'bg-yellow-100 text-yellow-700', label: 'Aguardando' },
    resolvido:    { cor: 'bg-green-100 text-green-700',  label: 'Resolvido' },
    cancelado:    { cor: 'bg-gray-100 text-gray-600',   label: 'Cancelado' },
  };

  const prioridadeConfig = {
    critica: { cor: 'bg-red-100 text-red-700',    label: 'Crítica' },
    alta:    { cor: 'bg-orange-100 text-orange-700', label: 'Alta' },
    media:   { cor: 'bg-yellow-100 text-yellow-700', label: 'Média' },
    baixa:   { cor: 'bg-green-100 text-green-700',  label: 'Baixa' },
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-500 text-lg">Carregando...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-[#1a1a2e] text-white px-6 py-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold">Elus Facilities</h1>
          <p className="text-sm text-gray-300">
            Olá, {usuario.nome} · <span className="capitalize">{usuario.role}</span>
          </p>
        </div>
        <button
          onClick={logout}
          className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-semibold transition"
        >
          Sair
        </button>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Cards de resumo */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total de Chamados', valor: chamados.length },
            { label: 'Abertos', valor: chamados.filter(c => c.status === 'aberto').length },
            { label: 'Em Andamento', valor: chamados.filter(c => c.status === 'em_andamento').length },
            { label: 'Ambientes', valor: ambientes.length },
          ].map((card) => (
            <div key={card.label} className="bg-white rounded-xl shadow-sm p-4 text-center">
              <p className="text-3xl font-bold text-[#1a1a2e]">{card.valor}</p>
              <p className="text-gray-500 text-sm mt-1">{card.label}</p>
            </div>
          ))}
        </div>

        {/* Lista de chamados */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-[#1a1a2e]">Chamados Recentes</h2>
            <div className="flex gap-3">
  <button
    onClick={() => navigate('/ambientes')}
    className="text-sm bg-[#1a1a2e] text-white px-3 py-1.5 rounded-lg hover:bg-[#2a2a4e] transition"
  >
    Ambientes
  </button>
  <button
    onClick={carregarDados}
    className="text-sm text-blue-600 hover:underline"
  >
    Atualizar
  </button>
</div>
          </div>

          {chamados.length === 0 ? (
            <p className="text-center text-gray-400 py-8">Nenhum chamado encontrado.</p>
          ) : (
            <div className="space-y-3">
              {chamados.map((c) => (
                <div
                  key={c.id}
                  onClick={() => navigate(`/chamados/${c.id}`)}
                  className="border border-gray-100 rounded-lg p-4 hover:bg-gray-50 cursor-pointer transition"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-[#1a1a2e]">
                        #{c.id} — {c.titulo}
                      </p>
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
        </div>
      </div>
    </div>
  );
}

export default Dashboard;