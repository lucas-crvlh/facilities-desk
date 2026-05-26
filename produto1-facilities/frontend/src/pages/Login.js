import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api';
import logo from '../logo.png';

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErro('');
    setLoading(true);
    try {
      const formData = new URLSearchParams();
      formData.append('username', email);
      formData.append('password', senha);
      const response = await api.post('/auth/login', formData, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
      localStorage.setItem('token', response.data.access_token);
      localStorage.setItem('usuario', JSON.stringify(response.data.usuario));
      navigate('/dashboard');
    } catch {
      setErro('Email ou senha incorretos');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <img src={logo} alt="Elus" className="w-20 h-20 rounded-2xl mb-4" />
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Grupo Elus Facilities</h1>
          <p className="text-gray-500 text-sm mt-1">Sistema de Gestão de Chamados</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
              placeholder="seu@email.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Senha</label>
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
              placeholder="••••••••"
              required
            />
          </div>

          {erro && (
            <p className="text-red-500 text-sm text-center">{erro}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#1a1a2e] text-white py-3 rounded-lg font-semibold text-sm hover:bg-[#2a2a4e] transition disabled:opacity-60"
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>

          <p className="text-center text-sm text-gray-500 mt-2">
            <button
              type="button"
              onClick={() => navigate('/esqueci-senha')}
              className="text-gray-400 hover:underline text-xs"
            >
              Esqueci minha senha
            </button>
          </p>

          <p className="text-center text-sm text-gray-500">
            Não tem conta?{' '}
            <button
              type="button"
              onClick={() => navigate('/cadastro')}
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

export default Login;