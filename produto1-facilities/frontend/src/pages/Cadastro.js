import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api/api';
import logo from '../logo.png';

function Cadastro() {
  const navigate = useNavigate();
  const { qr_id } = useParams();
  const [form, setForm] = useState({ nome: '', email: '', senha: '', confirmarSenha: '' });
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');

    if (form.senha !== form.confirmarSenha) {
      setErro('As senhas não coincidem.');
      return;
    }
    if (form.senha.length < 6) {
      setErro('A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/registro', {
        nome: form.nome,
        email: form.email,
        senha: form.senha,
        tenant_id: 1,
      });
      setSucesso(true);
    } catch (err) {
      setErro(err.response?.data?.detail || 'Erro ao criar conta. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  if (sucesso) return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-sm w-full">
        <p className="text-5xl mb-4">📧</p>
        <h2 className="text-xl font-bold text-[#1a1a2e] mb-2">Verifique seu e-mail</h2>
        <p className="text-gray-500 text-sm mb-6">
          Enviamos um link de confirmação para <strong>{form.email}</strong>.
          Confirme para ativar sua conta.
        </p>
        <button
          onClick={() => navigate(qr_id ? `/chamado/${qr_id}` : '/login')}
          className="w-full bg-[#1a1a2e] text-white py-3 rounded-lg font-semibold text-sm hover:bg-[#2a2a4e] transition"
        >
          {qr_id ? 'Voltar ao Chamado' : 'Ir para Login'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md">
        <div className="flex flex-col items-center mb-6">
          <img src={logo} alt="Elus" className="w-16 h-16 rounded-2xl mb-3" />
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Criar Conta</h1>
          <p className="text-gray-500 text-sm mt-1">Grupo Elus Facilities</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Nome completo *</label>
            <input
              name="nome"
              value={form.nome}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
              placeholder="João Silva"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">E-mail *</label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
              placeholder="joao@suaempresa.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Senha *</label>
            <input
              name="senha"
              type="password"
              value={form.senha}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
              placeholder="Mínimo 6 caracteres"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Confirmar senha *</label>
            <input
              name="confirmarSenha"
              type="password"
              value={form.confirmarSenha}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
              placeholder="Repita a senha"
              required
            />
          </div>

          {erro && <p className="text-red-500 text-sm text-center">{erro}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#1a1a2e] text-white py-3 rounded-lg font-semibold text-sm hover:bg-[#2a2a4e] transition disabled:opacity-60"
          >
            {loading ? 'Criando conta...' : 'Criar Conta'}
          </button>

          <p className="text-center text-sm text-gray-500">
            Já tem conta?{' '}
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="text-[#1a1a2e] font-semibold hover:underline"
            >
              Entrar
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Cadastro;