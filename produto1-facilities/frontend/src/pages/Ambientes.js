import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api';

function Ambientes() {
  const navigate  = useNavigate();
  const [ambientes, setAmbientes]     = useState([]);
  const [loading, setLoading]         = useState(true);
  const [criando, setCriando]         = useState(false);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [erro, setErro]               = useState('');
  const [sucesso, setSucesso]         = useState('');

  const [filtroPredio, setFiltroPredio] = useState('todos');
  const [filtroSetor, setFiltroSetor]   = useState('todos');

  // Formulário simplificado — apenas campos essenciais
  const [form, setForm] = useState({
    nome: '', tipo: 'sala', andar: '', setor: '',
  });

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
      setForm({ nome: '', tipo: 'sala', andar: '', setor: '' });
      setMostrarForm(false);
      carregarAmbientes();
      setTimeout(() => setSucesso(''), 3000);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setErro(typeof detail === 'string' ? detail : 'Erro ao criar ambiente.');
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
      setTimeout(() => setSucesso(''), 3000);
    } catch {
      setErro('Erro ao desativar ambiente.');
    }
  };

  const baixarQRCode = async (qr_code_id, nome) => {
    try {
      const res = await api.get(`/qrcodes/${qr_code_id}/imagem`, { responseType: 'blob' });
      const url  = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href  = url;
      link.setAttribute('download', `qrcode_${nome}.png`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setSucesso('QR Code baixado!');
      setTimeout(() => setSucesso(''), 2000);
    } catch {
      setErro('Erro ao baixar QR Code.');
    }
  };

  const tipoLabel = {
    sala: 'Sala', banheiro: 'Banheiro', laboratorio: 'Laboratório',
    corredor: 'Corredor', recepcao: 'Recepção', almoxarifado: 'Almoxarifado',
    equipamento: 'Equipamento', externo: 'Externo', outro: 'Outro'
  };

  const predios = [...new Set(ambientes.map(a => a.predio).filter(Boolean))];
  const setores = [...new Set(ambientes.map(a => a.setor).filter(Boolean))];

  const ambientesFiltrados = ambientes.filter(a => {
    const passaPredio = filtroPredio === 'todos' || a.predio === filtroPredio;
    const passaSetor  = filtroSetor  === 'todos' || a.setor  === filtroSetor;
    return passaPredio && passaSetor;
  });

  const agrupados = ambientesFiltrados.reduce((acc, a) => {
    const grupo = a.setor || 'Geral';
    if (!acc[grupo]) acc[grupo] = [];
    acc[grupo].push(a);
    return acc;
  }, {});

  const localizacaoCompleta = (a) => {
    const partes = [a.andar, a.setor].filter(Boolean);
    return partes.length > 0 ? partes.join(' › ') : (a.localizacao || '');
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
            <h1 className="text-lg font-bold">Gestão de Ambientes</h1>
          </div>
        </div>
        <button
          onClick={() => { setMostrarForm(!mostrarForm); setErro(''); }}
          className="bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-lg text-sm font-semibold transition"
        >
          + Novo Ambiente
        </button>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">

        {sucesso && (
          <div className="bg-green-50 border border-green-200 text-green-700 rounded-xl px-4 py-3 text-sm">✅ {sucesso}</div>
        )}
        {erro && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">❌ {erro}</div>
        )}

        {/* Formulário simplificado */}
        {mostrarForm && (
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h2 className="font-bold text-[#1a1a2e] mb-4">Novo Ambiente</h2>
            <form onSubmit={criarAmbiente} className="space-y-3">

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
                <label className="block text-sm font-semibold text-gray-700 mb-1">Tipo *</label>
                <select
                  value={form.tipo}
                  onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
                >
                  <option value="sala">Sala</option>
                  <option value="laboratorio">Laboratório</option>
                  <option value="banheiro">Banheiro</option>
                  <option value="corredor">Corredor</option>
                  <option value="recepcao">Recepção</option>
                  <option value="almoxarifado">Almoxarifado</option>
                  <option value="equipamento">Equipamento</option>
                  <option value="externo">Externo</option>
                  <option value="outro">Outro</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Andar</label>
                  <input
                    value={form.andar}
                    onChange={(e) => setForm({ ...form, andar: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
                    placeholder="Ex: 2º Andar"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Setor</label>
                  <input
                    value={form.setor}
                    onChange={(e) => setForm({ ...form, setor: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a2e]"
                    placeholder="Ex: TI"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <button type="submit" disabled={criando}
                  className="bg-[#1a1a2e] text-white px-6 py-2.5 rounded-lg font-semibold text-sm transition disabled:opacity-60">
                  {criando ? 'Criando...' : 'Criar Ambiente'}
                </button>
                <button type="button" onClick={() => setMostrarForm(false)}
                  className="bg-gray-100 text-gray-700 px-6 py-2.5 rounded-lg font-semibold text-sm">
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Filtros */}
        {(predios.length > 0 || setores.length > 0) && (
          <div className="bg-white rounded-xl shadow-sm px-4 py-3 flex flex-wrap gap-3 items-center">
            <span className="text-xs font-semibold text-gray-500">Filtrar:</span>
            {setores.length > 0 && (
              <select value={filtroSetor} onChange={(e) => setFiltroSetor(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none">
                <option value="todos">Todos os setores</option>
                {setores.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            )}
          </div>
        )}

        {/* Lista agrupada por setor */}
        <div className="space-y-4">
          {loading ? (
            <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-400">Carregando...</div>
          ) : ambientesFiltrados.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-400">
              Nenhum ambiente cadastrado.
            </div>
          ) : (
            Object.entries(agrupados).map(([grupo, lista]) => (
              <div key={grupo} className="bg-white rounded-xl shadow-sm overflow-hidden">
                <div className="bg-gray-50 border-b border-gray-100 px-4 py-2.5 flex items-center gap-2">
                  <span className="text-sm">🏢</span>
                  <span className="text-sm font-bold text-[#1a1a2e]">{grupo}</span>
                  <span className="text-xs text-gray-400">({lista.length})</span>
                </div>
                <div className="divide-y divide-gray-50">
                  {lista.map((a) => (
                    <div key={a.id} className="px-4 py-3">
                      <div className="flex justify-between items-center">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-[#1a1a2e] text-sm">{a.nome}</p>
                            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                              {tipoLabel[a.tipo] || a.tipo}
                            </span>
                          </div>
                          {localizacaoCompleta(a) && (
                            <p className="text-xs text-gray-400 mt-0.5">📍 {localizacaoCompleta(a)}</p>
                          )}
                        </div>
                        <div className="flex gap-2 flex-shrink-0 ml-3">
                          <button onClick={() => baixarQRCode(a.qr_code_id, a.nome)}
                            className="bg-blue-50 text-blue-700 hover:bg-blue-100 px-3 py-1.5 rounded-lg text-xs font-semibold transition">
                            📥 QR Code
                          </button>
                          <button onClick={() => desativarAmbiente(a.id, a.nome)}
                            className="bg-red-50 text-red-600 hover:bg-red-100 px-3 py-1.5 rounded-lg text-xs font-semibold transition">
                            Desativar
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        {ambientes.length > 0 && (
          <p className="text-center text-xs text-gray-400">{ambientes.length} ambiente(s) cadastrado(s)</p>
        )}
      </div>
    </div>
  );
}

export default Ambientes;