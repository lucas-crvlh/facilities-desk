import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api';

function Ambientes() {
  const navigate = useNavigate();
  const [ambientes, setAmbientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [criando, setCriando] = useState(false);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [form, setForm] = useState({ nome: '', localizacao: '', tipo: 'sala' });
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  useEffect(() => { carregarAmbientes(); }, []);

  const carregarAmbientes = async () => {
    try {
      const res = await api.get('/ambientes/');
      setAmbientes(res.data);
    } catch {
      setErro('Erro ao carregar ambientes.');
    } finally {
      setLoading(false);
    }
  };

  const criarAmbiente = async (e) => {
    e.preventDefault();
    setCriando(true);
    setErro('');
    try {
      await api.post('/ambientes/', form);
      setSucesso('Ambiente criado com sucesso!');
      setForm({ nome: '', localizacao: '', tipo: 'sala' });
      setMostrarForm(false);
      carregarAmbientes();
    } catch (err) {
      setErro(err.response?.data?.detail || 'Erro ao criar ambiente.');
    } finally {
      setCriando(false);
    }
  };

  const desativarAmbiente = async (id, nome) => {
    if (!window.confirm(`Desativar "${nome}"?`)) return;
    try {
      await api.delete(`/ambientes/${id}`);
      setSucesso('Ambiente desativado.');
      carregarAmbientes();
    } catch {
      setErro('Erro ao desativar ambiente.');
    }
  };

  const baixarQRCode = async (qr_code_id, nome) => {
    try {
      const res = await api.get(`/qrcodes/${qr_code_id}/imagem`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `qrcode_${nome}.png`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      setErro('Erro ao baixar QR Code.');
    }
  };

  const tipoLabel = {
    sala: 'Sala', banheiro: 'Banheiro', laboratorio: 'Laboratório',
    corredor: 'Corredor', recepcao: 'Recepção', almoxarifado: 'Almoxarifado',
    outro: 'Outro'
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-[#1a1a2e] text-white px-6 py-4 flex justify-between items-center">
        <div>
          <button onClick={() => navigate('/dashboard')} className="text-gray-300 hover:text-white text-sm mb-1 flex items-center gap-1">
            ← Voltar
          </button>
          <h1 className="text-lg font-bold">Gestão de Ambientes</h1>
        </div>
        <button
          onClick={() => setMostrarForm(!mostrarForm)}
          className="bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-lg text-sm font-semibold transition"
        >
          + Novo Ambiente
        </button>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">

        {/* Alertas */}
        {erro && <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">{erro}</div>}
        {sucesso && <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg px-4 py-3 text-sm">{sucesso}</div>}

        {/* Formulário */}
        {mostrarForm && (
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="font-bold text-[#1a1a2e] mb-4">Novo Ambiente</h2>
            <form onSubmit={criarAmbiente} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Nome *</label>
                <input
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
                  placeholder="Ex: Sala de Reunião 02"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Localização *</label>
                <input
                  value={form.localizacao}
                  onChange={(e) => setForm({ ...form, localizacao: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
                  placeholder="Ex: 2º andar, ala norte"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Tipo *</label>
                <select
                  value={form.tipo}
                  onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
                >
                  <option value="sala">Sala</option>
                  <option value="banheiro">Banheiro</option>
                  <option value="laboratorio">Laboratório</option>
                  <option value="corredor">Corredor</option>
                  <option value="recepcao">Recepção</option>
                  <option value="almoxarifado">Almoxarifado</option>
                  <option value="outro">Outro</option>
                </select>
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={criando}
                  className="bg-[#1a1a2e] text-white px-6 py-2.5 rounded-lg font-semibold text-sm transition disabled:opacity-60"
                >
                  {criando ? 'Criando...' : 'Criar Ambiente'}
                </button>
                <button
                  type="button"
                  onClick={() => setMostrarForm(false)}
                  className="bg-gray-100 text-gray-700 px-6 py-2.5 rounded-lg font-semibold text-sm"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Lista */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="font-bold text-[#1a1a2e] mb-4">
            Ambientes Cadastrados ({ambientes.length})
          </h2>

          {loading ? (
            <p className="text-gray-400 text-center py-8">Carregando...</p>
          ) : ambientes.length === 0 ? (
            <p className="text-gray-400 text-center py-8">Nenhum ambiente cadastrado.</p>
          ) : (
            <div className="space-y-3">
              {ambientes.map((a) => (
                <div key={a.id} className="border border-gray-100 rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-[#1a1a2e]">{a.nome}</p>
                      <p className="text-sm text-gray-500">{a.localizacao}</p>
                      <span className="inline-block mt-1 text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                        {tipoLabel[a.tipo] || a.tipo}
                      </span>
                    </div>
                    <div className="flex gap-2 flex-shrink-0 ml-2">
                      <button
                        onClick={() => baixarQRCode(a.qr_code_id, a.nome)}
                        className="bg-blue-50 text-blue-700 hover:bg-blue-100 px-3 py-1.5 rounded-lg text-xs font-semibold transition"
                      >
                        📥 QR Code
                      </button>
                      <button
                        onClick={() => desativarAmbiente(a.id, a.nome)}
                        className="bg-red-50 text-red-600 hover:bg-red-100 px-3 py-1.5 rounded-lg text-xs font-semibold transition"
                      >
                        Desativar
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">
                    QR: {a.qr_code_id.substring(0, 8)}...
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Ambientes;