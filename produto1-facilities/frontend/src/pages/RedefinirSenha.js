import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/api';
import logo from '../logo.png';

function RedefinirSenha() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ nova_senha: '', confirmar: '' });
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');

    if (form.nova_senha !== form.confirmar) {
      setErro('As senhas não coincidem.');
      return;
    }
    if (form.nova_senha.length < 6) {
      setErro('A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/redefinir-senha', {
        token,
        nova_senha: form.nova_senha,
      });
      setSucesso(true);
    } catch (err) {
      setErro(err.response?.data?.detail || 'Token inválido ou expirado.');
    } finally {
      setLoading(false);
    }
  };

  if (sucesso) return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-sm w-full">
        <p className="text-5xl mb-4">✅</p>
        <h2 className="text-xl font-bold text-[#1a1a2e] mb-2">Senha redefinida!</h2>
        <p className="text-gray-500 text-sm mb-6">
          Sua senha foi alterada com sucesso. Você já pode fazer login.
        </p>
        <button
          onClick={() => navigate('/login')}
          className="w-full bg-[#1a1a2e] text-white py-3 rounded-lg font-semibold text-sm hover:bg-[#2a2a4e] transition"
        >
          Ir para Login
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md">
        <div className="flex flex-col items-center mb-6">
          <img src={logo} alt="Elus" className="w-16 h-16 rounded-2xl mb-3" />
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Redefinir Senha</h1>
          <p className="text-gray-500 text-sm mt-1">Grupo Elus Facilities</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Nova senha *</label>
            <input
              type="password"
              value={form.nova_senha}
              onChange={(e) => setForm({ ...form, nova_senha: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
              placeholder="Mínimo 6 caracteres"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Confirmar senha *</label>
            <input
              type="password"
              value={form.confirmar}
              onChange={(e) => setForm({ ...form, confirmar: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
              placeholder="Repita a nova senha"
              required
            />
          </div>

          {erro && <p className="text-red-500 text-sm text-center">{erro}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#1a1a2e] text-white py-3 rounded-lg font-semibold text-sm hover:bg-[#2a2a4e] transition disabled:opacity-60"
          >
            {loading ? 'Salvando...' : 'Salvar nova senha'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default RedefinirSenha;