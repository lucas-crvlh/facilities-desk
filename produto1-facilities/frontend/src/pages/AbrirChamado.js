import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/api';

function AbrirChamado() {
  const navigate = useNavigate();
  const { qr_id } = useParams();
  const [ambiente, setAmbiente] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [sucesso, setSucesso] = useState(null);
  const [erro, setErro] = useState('');

  const [form, setForm] = useState({
    titulo: '',
    descricao: '',
    categoria: 'outro',
    prioridade: 'media',
    nome_solicitante: '',
    email_solicitante: '',
  });

  useEffect(() => { carregarAmbiente(); }, [qr_id]);

  const carregarAmbiente = async () => {
    try {
      const res = await api.get(`/ambientes/${qr_id}`);
      setAmbiente(res.data);
    } catch {
      setErro('QR Code inválido ou ambiente não encontrado.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setErro('');
    try {
      const formData = new FormData();
      formData.append('qr_id', qr_id);
      Object.entries(form).forEach(([k, v]) => formData.append(k, v));
      const res = await api.post('/chamados/', formData);
      setSucesso(res.data);
    } catch {
      setErro('Erro ao abrir chamado. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-500">Carregando...</p>
    </div>
  );

  if (erro && !ambiente) return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow p-8 text-center max-w-sm w-full">
        <p className="text-4xl mb-4">❌</p>
        <p className="text-red-600 font-semibold">{erro}</p>
      </div>
    </div>
  );

  if (sucesso) return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-sm w-full">
        <p className="text-6xl mb-4">✅</p>
        <h2 className="text-2xl font-bold text-[#1a1a2e] mb-2">Chamado Aberto!</h2>
        <p className="text-3xl font-bold text-green-600 mb-1">#{sucesso.numero_chamado}</p>
        <p className="text-gray-500 text-sm">SLA: {sucesso.sla_horas}h</p>
        <p className="text-gray-500 text-sm mt-1">{sucesso.mensagem}</p>
        <button
          onClick={() => {
            setSucesso(null);
            setForm({ titulo: '', descricao: '', categoria: 'outro', prioridade: 'media', nome_solicitante: '', email_solicitante: '' });
          }}
          className="mt-6 w-full bg-[#1a1a2e] text-white py-4 rounded-xl font-semibold text-base hover:bg-[#2a2a4e] transition"
        >
          Abrir Novo Chamado
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-6">
      {/* Header mobile */}
      <div className="flex items-center gap-3 mb-6">
        <img src={require('../logo.png')} alt="Elus" className="w-10 h-10 rounded-xl" />
        <div>
          <h1 className="text-lg font-bold text-[#1a1a2e]">Abrir Chamado</h1>
          <p className="text-xs text-gray-500">Grupo Elus Facilities</p>
        </div>
      </div>

      {ambiente && (
        <div className="bg-blue-50 text-blue-700 rounded-xl px-4 py-3 text-sm mb-5 flex items-center gap-2">
          <span>📍</span>
          <span className="font-semibold">{ambiente.nome}</span>
          <span className="text-blue-500">— {ambiente.localizacao}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm p-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Seu nome *</label>
            <input
              name="nome_solicitante"
              value={form.nome_solicitante}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
              placeholder="João Silva"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Email (opcional)</label>
            <input
              name="email_solicitante"
              value={form.email_solicitante}
              onChange={handleChange}
              type="email"
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
              placeholder="joao@empresa.com"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Título do problema *</label>
            <input
              name="titulo"
              value={form.titulo}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
              placeholder="Ex: Ar-condicionado não funciona"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Descrição</label>
            <textarea
              name="descricao"
              value={form.descricao}
              onChange={handleChange}
              rows={3}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#1a1a2e] resize-none"
              placeholder="Descreva o problema com mais detalhes..."
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Categoria</label>
            <select
              name="categoria"
              value={form.categoria}
              onChange={handleChange}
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
            <label className="block text-sm font-semibold text-gray-700 mb-1">Prioridade</label>
            <select
              name="prioridade"
              value={form.prioridade}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
            >
              <option value="baixa">Baixa (72h)</option>
              <option value="media">Média (24h)</option>
              <option value="alta">Alta (8h)</option>
              <option value="critica">Crítica (2h)</option>
            </select>
          </div>

          {erro && <p className="text-red-500 text-sm text-center">{erro}</p>}

          <button
            type="submit"
            disabled={enviando}
            className="w-full bg-[#1a1a2e] text-white py-4 rounded-xl font-semibold text-base hover:bg-[#2a2a4e] transition disabled:opacity-60"
          >
            {enviando ? 'Enviando...' : 'Abrir Chamado'}
          </button>

          <p className="text-center text-sm text-gray-500">
            Primeira vez aqui?{' '}
            <button
              type="button"
              onClick={() => navigate(`/cadastro/${qr_id}`)}
              className="text-[#1a1a2e] font-semibold hover:underline"
            >
              Criar conta
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}

export default AbrirChamado;