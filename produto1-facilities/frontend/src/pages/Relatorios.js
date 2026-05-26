import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import api from '../api/api';

const CORES = {
  aberto: '#ef4444',
  em_andamento: '#f97316',
  aguardando: '#eab308',
  resolvido: '#22c55e',
  cancelado: '#6b7280',
};

const CORES_PRIORIDADE = {
  critica: '#ef4444',
  alta: '#f97316',
  media: '#eab308',
  baixa: '#22c55e',
};

function Relatorios() {
  const navigate = useNavigate();
  const [chamados, setChamados] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { carregarDados(); }, []);

  const carregarDados = async () => {
    try {
      const res = await api.get('/chamados/');
      setChamados(res.data);
    } catch {
      console.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  // Dados para gráfico de status
  const dadosStatus = Object.entries(
    chamados.reduce((acc, c) => {
      acc[c.status] = (acc[c.status] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({
    name: name.replace('_', ' '),
    value,
    fill: CORES[name] || '#6b7280'
  }));

  // Dados para gráfico de prioridade
  const dadosPrioridade = Object.entries(
    chamados.reduce((acc, c) => {
      acc[c.prioridade] = (acc[c.prioridade] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({
    name,
    value,
    fill: CORES_PRIORIDADE[name] || '#6b7280'
  }));

  // Dados para gráfico de categoria
  const dadosCategoria = Object.entries(
    chamados.reduce((acc, c) => {
      acc[c.categoria] = (acc[c.categoria] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }))
   .sort((a, b) => b.value - a.value);

  // Métricas
  const total = chamados.length;
  const resolvidos = chamados.filter(c => c.status === 'resolvido').length;
  const slaVencidos = chamados.filter(c => c.sla_vencido).length;
  const taxaResolucao = total > 0 ? Math.round((resolvidos / total) * 100) : 0;

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-500">Carregando...</p>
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
            <h1 className="text-lg font-bold">Relatórios</h1>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total de Chamados', valor: total, cor: 'text-[#1a1a2e]' },
            { label: 'Resolvidos', valor: resolvidos, cor: 'text-green-600' },
            { label: 'SLA Vencidos', valor: slaVencidos, cor: 'text-red-600' },
            { label: 'Taxa de Resolução', valor: `${taxaResolucao}%`, cor: 'text-blue-600' },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white rounded-xl shadow-sm p-4 text-center">
              <p className={`text-3xl font-bold ${kpi.cor}`}>{kpi.valor}</p>
              <p className="text-gray-500 text-sm mt-1">{kpi.label}</p>
            </div>
          ))}
        </div>

        {/* Gráfico de Status e Prioridade */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="font-bold text-[#1a1a2e] mb-4">Chamados por Status</h2>
            {dadosStatus.length === 0 ? (
              <p className="text-gray-400 text-center py-8">Sem dados</p>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={dadosStatus}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {dadosStatus.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="font-bold text-[#1a1a2e] mb-4">Chamados por Prioridade</h2>
            {dadosPrioridade.length === 0 ? (
              <p className="text-gray-400 text-center py-8">Sem dados</p>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={dadosPrioridade}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {dadosPrioridade.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Gráfico de Categoria */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="font-bold text-[#1a1a2e] mb-4">Chamados por Categoria</h2>
          {dadosCategoria.length === 0 ? (
            <p className="text-gray-400 text-center py-8">Sem dados</p>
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

      </div>
    </div>
  );
}

export default Relatorios;