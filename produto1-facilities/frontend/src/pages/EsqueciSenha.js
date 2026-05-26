import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api';
import logo from '../logo.png';

function EsqueciSenha() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/solicitar-reset', { email });
      setEnviado(true);
    } catch {
      setEnviado(true); // Mostra sucesso mesmo com erro para não enumerar e-mails
    } finally {
      setLoading(false);
    }
  };

  if (enviado) return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-sm w-full">
        <p className="text-5xl mb-4">📧</p>
        <h2 className="text-xl font-bold text-[#1a1a2e] mb-2">Verifique seu e-mail</h2>
        <p className="text-gray-500 text-sm mb-6">
          Se o e-mail existir no sistema, você receberá as instruções para redefinir sua senha.
        </p>
        <button
          onClick={() => navigate('/login')}
          className="w-full bg-[#1a1a2e] text-white py-3 rounded-lg font-semibold text-sm hover:bg-[#2a2a4e] transition"
        >
          Voltar ao Login
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md">
        <div className="flex flex-col items-center mb-6">
          <img src={logo} alt="Elus" className="w-16 h-16 rounded-2xl mb-3" />
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Esqueci minha senha</h1>
          <p className="text-gray-500 text-sm mt-1">Grupo Elus Facilities</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">E-mail *</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
              placeholder="seu@email.com"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#1a1a2e] text-white py-3 rounded-lg font-semibold text-sm hover:bg-[#2a2a4e] transition disabled:opacity-60"
          >
            {loading ? 'Enviando...' : 'Enviar instruções'}
          </button>

          <p className="text-center text-sm text-gray-500">
            Lembrou a senha?{' '}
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

export default EsqueciSenha;