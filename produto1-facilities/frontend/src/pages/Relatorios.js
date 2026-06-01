import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import api from '../api/api';

const CORES_STATUS = {
  aberto:       '#3b82f6',
  triagem:      '#8b5cf6',
  em_andamento: '#f97316',
  aguardando:   '#eab308',
  atrasado:     '#ef4444',
  resolvido:    '#22c55e',
  cancelado:    '#6b7280',
};

const CORES_PRIORIDADE = {
  critica: '#ef4444',
  alta:    '#f97316',
  media:   '#eab308',
  baixa:   '#22c55e',
};

function Relatorios() {
  const navigate = useNavigate();
  const [chamados, setChamados] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => { carregarDados(); }, []);

  const carregarDados = async () => {
    try {
      // Busca todas as páginas para ter dados completos
      const res = await api.get('/chamados/?page=1&size=500');
      setChamados(res.data.items || []);
    } catch {
      console.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  // ── Métricas ──────────────────────────────────────────────────────
  const total       = chamados.length;
  const resolvidos  = chamados.filter(c => c.status === 'resolvido').length;
  const atrasados   = chamados.filter(c => c.status === 'atrasado').length;
  const emAberto    = chamados.filter(c => ['aberto', 'triagem', 'em_andamento', 'aguardando'].includes(c.status)).length;
  const taxaResolucao = total > 0 ? Math.round((resolvidos / total) * 100) : 0;

  // Tempo médio de resolução em horas
  const tempoMedioResolucao = (() => {
    const resolvidos_com_tempo = chamados.filter(c => c.status === 'resolvido' && c.resolvido_em && c.aberto_em);
    if (resolvidos_com_tempo.length === 0) return null;
    const soma = resolvidos_com_tempo.reduce((acc, c) => {
      const diff = new Date(c.resolvido_em) - new Date(c.aberto_em);
      return acc + diff / (1000 * 60 * 60);
    }, 0);
    return Math.round(soma / resolvidos_com_tempo.length);
  })();

  // ── Gráficos ──────────────────────────────────────────────────────
  const dadosStatus = Object.entries(
    chamados.reduce((acc, c) => { acc[c.status] = (acc[c.status] || 0) + 1; return acc; }, {})
  ).map(([name, value]) => ({ name: name.replace('_', ' '), value, fill: CORES_STATUS[name] || '#6b7280' }));

  const dadosPrioridade = Object.entries(
    chamados.filter(c => c.prioridade).reduce((acc, c) => {
      acc[c.prioridade] = (acc[c.prioridade] || 0) + 1; return acc;
    }, {})
  ).map(([name, value]) => ({ name, value, fill: CORES_PRIORIDADE[name] || '#6b7280' }));

  const dadosCategoria = Object.entries(
    chamados.filter(c => c.categoria).reduce((acc, c) => {
      acc[c.categoria] = (acc[c.categoria] || 0) + 1; return acc;
    }, {})
  ).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);

  // SLA médio por prioridade (em horas, para chamados resolvidos)
  const slaMedioPorPrioridade = (() => {
    const grupos = { critica: [], alta: [], media: [], baixa: [] };
    chamados.filter(c => c.status === 'resolvido' && c.prioridade && c.resolvido_em && c.aberto_em)
      .forEach(c => {
        const horas = (new Date(c.resolvido_em) - new Date(c.aberto_em)) / (1000 * 60 * 60);
        if (grupos[c.prioridade]) grupos[c.prioridade].push(horas);
      });
    return Object.entries(grupos)
      .filter(([_, arr]) => arr.length > 0)
      .map(([prioridade, arr]) => ({
        prioridade,
        media: Math.round(arr.reduce((a, b) => a + b, 0) / arr.length),
        quantidade: arr.length
      }));
  })();

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-500">Carregando...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-[#1a1a2e] text-white px-6 py-4">
        <button onClick={() => navigate('/dashboard')} className="text-gray-300 hover:text-white text-sm mb-1 flex items-center gap-1">
          ← Voltar
        </button>
        <div className="flex items-center gap-3">
          <img src={require('../logo.png')} alt="Elus" className="w-7 h-7 rounded-lg" />
          <h1 className="text-lg font-bold">Relatórios</h1>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total de Chamados',    valor: total,              cor: 'text-[#1a1a2e]' },
            { label: 'Em Aberto',            valor: emAberto,           cor: 'text-orange-600' },
            { label: 'Resolvidos',           valor: resolvidos,         cor: 'text-green-600'  },
            { label: 'Taxa de Resolução',    valor: `${taxaResolucao}%`, cor: 'text-blue-600'  },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white rounded-xl shadow-sm p-4 text-center">
              <p className={`text-3xl font-bold ${kpi.cor}`}>{kpi.valor}</p>
              <p className="text-gray-500 text-sm mt-1">{kpi.label}</p>
            </div>
          ))}
        </div>

        {/* Métricas de SLA */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl shadow-sm p-4 text-center">
            <p className="text-3xl font-bold text-red-600">{atrasados}</p>
            <p className="text-gray-500 text-sm mt-1">Chamados Atrasados</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4 text-center">
            <p className="text-3xl font-bold text-purple-600">
              {tempoMedioResolucao !== null ? `${tempoMedioResolucao}h` : '—'}
            </p>
            <p className="text-gray-500 text-sm mt-1">Tempo Médio de Resolução</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4 text-center">
            <p className="text-3xl font-bold text-yellow-600">
              {total > 0 ? Math.round((atrasados / total) * 100) : 0}%
            </p>
            <p className="text-gray-500 text-sm mt-1">Taxa de Atraso</p>
          </div>
        </div>

        {/* Status e Prioridade */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="font-bold text-[#1a1a2e] mb-4">Chamados por Status</h2>
            {dadosStatus.length === 0 ? (
              <p className="text-gray-400 text-center py-8">Sem dados</p>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={dadosStatus} cx="50%" cy="50%" outerRadius={80} dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}>
                    {dadosStatus.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="font-bold text-[#1a1a2e] mb-4">Chamados por Prioridade</h2>
            {dadosPrioridade.length === 0 ? (
              <p className="text-gray-400 text-center py-8">Sem dados — chamados ainda sem triagem</p>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={dadosPrioridade} cx="50%" cy="50%" outerRadius={80} dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}>
                    {dadosPrioridade.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Categoria */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="font-bold text-[#1a1a2e] mb-4">Chamados por Categoria</h2>
          {dadosCategoria.length === 0 ? (
            <p className="text-gray-400 text-center py-8">Sem dados — chamados ainda sem triagem</p>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={dadosCategoria}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#1a1a2e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* SLA médio por prioridade */}
        {slaMedioPorPrioridade.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="font-bold text-[#1a1a2e] mb-4">Tempo Médio de Resolução por Prioridade</h2>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={slaMedioPorPrioridade}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="prioridade" />
                <YAxis allowDecimals={false} unit="h" />
                <Tooltip formatter={(v) => `${v}h`} />
                <Bar dataKey="media" radius={[4, 4, 0, 0]}>
                  {slaMedioPorPrioridade.map((entry, i) => (
                    <Cell key={i} fill={CORES_PRIORIDADE[entry.prioridade] || '#6b7280'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

      </div>
    </div>
  );
}

export default Relatorios;