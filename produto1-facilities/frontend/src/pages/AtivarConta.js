import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/api';

function AtivarConta() {
  const { token }    = useParams();
  const navigate     = useNavigate();
  const [convite, setConvite]   = useState(null);
  const [senha, setSenha]       = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [loading, setLoading]   = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro]         = useState('');
  const [sucesso, setSucesso]   = useState(false);

  useEffect(() => { verificarConvite(); }, [token]);

  const verificarConvite = async () => {
    try {
      const res = await api.get(`/auth/convite/${token}`);
      setConvite(res.data);
    } catch {
      setErro('Convite inválido ou expirado. Solicite um novo convite ao administrador.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');

    if (senha.length < 8) {
      setErro('A senha deve ter no mínimo 8 caracteres');
      return;
    }
    if (senha !== confirmar) {
      setErro('As senhas não coincidem');
      return;
    }

    setEnviando(true);
    try {
      await api.post('/auth/ativar', { token, senha });
      setSucesso(true);
    } catch (err) {
      setErro(err.response?.data?.detail || 'Erro ao ativar conta. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-500">Verificando convite...</p>
    </div>
  );

  if (erro && !convite) return (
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
        <h2 className="text-2xl font-bold text-[#1a1a2e] mb-2">Conta ativada!</h2>
        <p className="text-gray-500 text-sm mb-6">
          Bem-vindo ao Elus Facilities, <strong>{convite?.nome}</strong>.
          Sua conta está pronta para uso.
        </p>
        <button
          onClick={() => navigate('/login')}
          className="w-full bg-[#1a1a2e] text-white py-4 rounded-xl font-semibold hover:bg-[#2a2a4e] transition"
        >
          Fazer Login
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-sm p-6 max-w-sm w-full">

        <div className="text-center mb-6">
          <img src={require('../logo.png')} alt="Elus" className="w-12 h-12 rounded-xl mx-auto mb-3" />
          <h1 className="text-xl font-bold text-[#1a1a2e]">Ativar Conta</h1>
          <p className="text-sm text-gray-500 mt-1">Elus Facilities</p>
        </div>

        {/* Dados do convite */}
        <div className="bg-blue-50 rounded-xl px-4 py-3 mb-5">
          <p className="text-sm font-semibold text-blue-700">{convite?.nome}</p>
          <p className="text-xs text-blue-500">{convite?.email}</p>
          <p className="text-xs text-blue-500 capitalize mt-0.5">
            {convite?.cargo || convite?.role} · {convite?.departamento}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Criar senha
            </label>
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
              placeholder="Mínimo 8 caracteres"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Confirmar senha
            </label>
            <input
              type="password"
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
              placeholder="Repita a senha"
              required
            />
          </div>

          {erro && <p className="text-red-500 text-sm text-center">{erro}</p>}

          <button
            type="submit"
            disabled={enviando}
            className="w-full bg-[#1a1a2e] text-white py-4 rounded-xl font-semibold text-base hover:bg-[#2a2a4e] transition disabled:opacity-60"
          >
            {enviando ? 'Ativando...' : 'Ativar Minha Conta'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AtivarConta;