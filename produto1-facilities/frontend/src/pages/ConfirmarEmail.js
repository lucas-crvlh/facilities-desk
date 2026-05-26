import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/api';
import logo from '../logo.png';

function ConfirmarEmail() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('carregando');
  const chamado = useRef(false);

  useEffect(() => {
    if (chamado.current) return;
    chamado.current = true;
    confirmar();
  }, [token]);

  const confirmar = async () => {
    try {
      await api.get(`/auth/confirmar-email/${token}`);
      setStatus('sucesso');
    } catch {
      setStatus('erro');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-sm w-full">
        <img src={logo} alt="Elus" className="w-16 h-16 rounded-2xl mx-auto mb-4" />

        {status === 'carregando' && (
          <>
            <p className="text-2xl mb-2">⏳</p>
            <h2 className="text-xl font-bold text-[#1a1a2e]">Confirmando...</h2>
          </>
        )}

        {status === 'sucesso' && (
          <>
            <p className="text-5xl mb-4">✅</p>
            <h2 className="text-xl font-bold text-[#1a1a2e] mb-2">E-mail confirmado!</h2>
            <p className="text-gray-500 text-sm mb-6">
              Sua conta está ativa. Você já pode fazer login.
            </p>
            <button
              onClick={() => navigate('/login')}
              className="w-full bg-[#1a1a2e] text-white py-3 rounded-lg font-semibold text-sm hover:bg-[#2a2a4e] transition"
            >
              Ir para Login
            </button>
          </>
        )}

        {status === 'erro' && (
          <>
            <p className="text-5xl mb-4">❌</p>
            <h2 className="text-xl font-bold text-[#1a1a2e] mb-2">Link inválido</h2>
            <p className="text-gray-500 text-sm mb-6">
              Este link de confirmação é inválido ou já foi usado.
            </p>
            <button
              onClick={() => navigate('/login')}
              className="w-full bg-[#1a1a2e] text-white py-3 rounded-lg font-semibold text-sm hover:bg-[#2a2a4e] transition"
            >
              Voltar ao Login
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default ConfirmarEmail;