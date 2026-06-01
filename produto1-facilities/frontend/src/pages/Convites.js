import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api';

function Convites() {
  const navigate = useNavigate();
  const [convites, setConvites]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [criando, setCriando]         = useState(false);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [erro, setErro]               = useState('');
  const [sucesso, setSucesso]         = useState('');

  const [form, setForm] = useState({
    email: '', nome: '', role: 'tecnico', departamento: '', cargo: ''
  });

  useEffect(() => { carregarConvites(); }, []);

  const carregarConvites = async () => {
    try {
      const res = await api.get('/convites/');
      setConvites(res.data);
    } catch {
      setErro('Erro ao carregar convites.');
    } finally {
      setLoading(false);
    }
  };

  const criarConvite = async (e) => {
    e.preventDefault();
    setCriando(true);
    setErro('');
    try {
      await api.post('/convites/', form);
      setSucesso(`Convite enviado para ${form.email}`);
      setForm({ email: '', nome: '', role: 'tecnico', departamento: '', cargo: '' });
      setMostrarForm(false);
      carregarConvites();
      setTimeout(() => setSucesso(''), 4000);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setErro(typeof detail === 'string' ? detail : 'Erro ao criar convite.');
    } finally {
      setCriando(false);
    }
  };

  const reenviarConvite = async (id, email) => {
    try {
      await api.post(`/convites/${id}/reenviar`);
      setSucesso(`Convite reenviado para ${email}`);
      carregarConvites();
      setTimeout(() => setSucesso(''), 3000);
    } catch {
      setErro('Erro ao reenviar convite.');
    }
  };

  const roleLabel = {
    tecnico: 'Técnico',
    gestor:  'Gestor',
    admin:   'Admin',
    diretor: 'Diretor',
  };

  const roleCor = {
    tecnico: 'bg-blue-100 text-blue-700',
    gestor:  'bg-purple-100 text-purple-700',
    admin:   'bg-red-100 text-red-700',
    diretor: 'bg-gray-100 text-gray-700',
  };

  const getStatus = (c) => {
    if (c.usado)    return { label: 'Ativado',  cor: 'bg-green-100 text-green-700' };
    if (c.expirado) return { label: 'Expirado', cor: 'bg-red-100 text-red-600' };
    return             { label: 'Pendente',  cor: 'bg-yellow-100 text-yellow-700' };
  };

  return (
    <div className="min-h-screen bg-gray-100">

      <div className="bg-[#1a1a2e] text-white px-4 py-4 flex justify-between items-center">
        <div>
          <button onClick={() => navigate('/dashboard')} className="text-gray-300 hover:text-white text-sm mb-1 flex items-center gap-1">
            ← Voltar
          </button>
          <div className="flex items-center gap-3">
            <img src={require('../logo.png')} alt="Elus" className="w-7 h-7 rounded-lg" />
            <h1 className="text-lg font-bold">Convites de Acesso</h1>
          </div>
        </div>
        <button
          onClick={() => { setMostrarForm(!mostrarForm); setErro(''); }}
          className="bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-lg text-sm font-semibold transition"
        >
          + Convidar
        </button>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">

        {sucesso && (
          <div className="bg-green-50 border border-green-200 text-green-700 rounded-xl px-4 py-3 text-sm">
            ✅ {sucesso}
          </div>
        )}
        {erro && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
            ❌ {erro}
          </div>
        )}

        {/* Formulário */}
        {mostrarForm && (
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h2 className="font-bold text-[#1a1a2e] mb-4">Novo Convite</h2>
            <form onSubmit={criarConvite} className="space-y-3">

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Nome *</label>
                  <input
                    value={form.nome}
                    onChange={(e) => setForm({ ...form, nome: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
                    placeholder="Nome completo"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">E-mail *</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
                    placeholder="email@empresa.com"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Perfil *</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
                  >
                    <option value="tecnico">Técnico</option>
                    <option value="gestor">Gestor</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Departamento</label>
                  <input
                    value={form.departamento}
                    onChange={(e) => setForm({ ...form, departamento: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
                    placeholder="Ex: TI"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Cargo</label>
                  <input
                    value={form.cargo}
                    onChange={(e) => setForm({ ...form, cargo: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
                    placeholder="Ex: Técnico de TI"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <button type="submit" disabled={criando}
                  className="bg-[#1a1a2e] text-white px-6 py-2.5 rounded-lg font-semibold text-sm transition disabled:opacity-60">
                  {criando ? 'Enviando...' : 'Enviar Convite'}
                </button>
                <button type="button" onClick={() => setMostrarForm(false)}
                  className="bg-gray-100 text-gray-700 px-6 py-2.5 rounded-lg font-semibold text-sm">
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Lista */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <h2 className="font-bold text-[#1a1a2e]">
              Convites ({convites.length})
            </h2>
          </div>

          {loading ? (
            <p className="text-center text-gray-400 py-8">Carregando...</p>
          ) : convites.length === 0 ? (
            <p className="text-center text-gray-400 py-8">Nenhum convite enviado ainda.</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {convites.map((c) => {
                const st = getStatus(c);
                return (
                  <div key={c.id} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-[#1a1a2e] text-sm">{c.nome}</p>
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${roleCor[c.role] || 'bg-gray-100 text-gray-600'}`}>
                          {roleLabel[c.role] || c.role}
                        </span>
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${st.cor}`}>
                          {st.label}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">{c.email}</p>
                      {(c.departamento || c.cargo) && (
                        <p className="text-xs text-gray-400">
                          {[c.cargo, c.departamento].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      <p className="text-xs text-gray-300 mt-0.5">
                        Expira: {new Date(c.expira_em).toLocaleDateString('pt-BR')}
                      </p>
                    </div>

                    {!c.usado && (
                      <button
                        onClick={() => reenviarConvite(c.id, c.email)}
                        className="bg-blue-50 text-blue-700 hover:bg-blue-100 px-3 py-1.5 rounded-lg text-xs font-semibold transition flex-shrink-0"
                      >
                        Reenviar
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <p className="text-center text-xs text-gray-400">
          Convites expiram em 7 dias após o envio.
        </p>
      </div>
    </div>
  );
}

export default Convites;