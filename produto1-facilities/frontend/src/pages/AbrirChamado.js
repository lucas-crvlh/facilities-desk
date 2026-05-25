import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/api';

function AbrirChamado() {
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

  useEffect(() => {
    carregarAmbiente();
  }, [qr_id]);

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

  if (loading) return <div style={styles.loading}>Carregando...</div>;
  if (erro && !ambiente) return <div style={styles.erro}>{erro}</div>;

  if (sucesso) return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.sucessoIcon}>✅</div>
        <h2 style={styles.sucessoTitulo}>Chamado Aberto!</h2>
        <p style={styles.sucessoNumero}>Número: #{sucesso.numero_chamado}</p>
        <p style={styles.sucessoInfo}>SLA: {sucesso.sla_horas}h</p>
        <p style={styles.sucessoInfo}>{sucesso.mensagem}</p>
      </div>
    </div>
  );

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.titulo}>Abrir Chamado</h1>
        {ambiente && (
          <div style={styles.ambienteTag}>
            📍 {ambiente.nome} — {ambiente.localizacao}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={styles.campo}>
            <label style={styles.label}>Seu nome *</label>
            <input
              name="nome_solicitante"
              value={form.nome_solicitante}
              onChange={handleChange}
              style={styles.input}
              placeholder="João Silva"
              required
            />
          </div>

          <div style={styles.campo}>
            <label style={styles.label}>Email (opcional)</label>
            <input
              name="email_solicitante"
              value={form.email_solicitante}
              onChange={handleChange}
              style={styles.input}
              placeholder="joao@empresa.com"
              type="email"
            />
          </div>

          <div style={styles.campo}>
            <label style={styles.label}>Título do problema *</label>
            <input
              name="titulo"
              value={form.titulo}
              onChange={handleChange}
              style={styles.input}
              placeholder="Ex: Ar-condicionado não funciona"
              required
            />
          </div>

          <div style={styles.campo}>
            <label style={styles.label}>Descrição</label>
            <textarea
              name="descricao"
              value={form.descricao}
              onChange={handleChange}
              style={{ ...styles.input, height: '80px', resize: 'vertical' }}
              placeholder="Descreva o problema com mais detalhes..."
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div style={styles.campo}>
              <label style={styles.label}>Categoria</label>
              <select name="categoria" value={form.categoria} onChange={handleChange} style={styles.input}>
                <option value="eletrica">Elétrica</option>
                <option value="hidraulica">Hidráulica</option>
                <option value="climatizacao">Climatização</option>
                <option value="mobiliario">Mobiliário</option>
                <option value="estrutural">Estrutural</option>
                <option value="seguranca">Segurança</option>
                <option value="outro">Outro</option>
              </select>
            </div>

            <div style={styles.campo}>
              <label style={styles.label}>Prioridade</label>
              <select name="prioridade" value={form.prioridade} onChange={handleChange} style={styles.input}>
                <option value="baixa">Baixa (72h)</option>
                <option value="media">Média (24h)</option>
                <option value="alta">Alta (8h)</option>
                <option value="critica">Crítica (2h)</option>
              </select>
            </div>
          </div>

          {erro && <p style={styles.erroTexto}>{erro}</p>}

          <button type="submit" style={styles.botao} disabled={enviando}>
            {enviando ? 'Enviando...' : 'Abrir Chamado'}
          </button>
        </form>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh', backgroundColor: '#f0f2f5',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: '20px',
  },
  loading: { textAlign: 'center', padding: '40px', fontSize: '18px' },
  erro: { textAlign: 'center', padding: '40px', color: '#e53e3e', fontSize: '18px' },
  card: {
    backgroundColor: '#fff', padding: '32px', borderRadius: '12px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.1)', width: '100%', maxWidth: '480px',
  },
  titulo: { fontSize: '22px', color: '#1a1a2e', marginTop: 0, marginBottom: '12px' },
  ambienteTag: {
    backgroundColor: '#ebf8ff', color: '#2b6cb0', padding: '8px 12px',
    borderRadius: '8px', fontSize: '13px', marginBottom: '20px',
  },
  campo: { marginBottom: '14px' },
  label: { display: 'block', marginBottom: '6px', fontWeight: '600', color: '#333', fontSize: '13px' },
  input: {
    width: '100%', padding: '10px 12px', borderRadius: '8px',
    border: '1px solid #ddd', fontSize: '14px', boxSizing: 'border-box',
  },
  botao: {
    width: '100%', padding: '12px', backgroundColor: '#1a1a2e',
    color: '#fff', border: 'none', borderRadius: '8px',
    fontSize: '16px', fontWeight: '600', cursor: 'pointer', marginTop: '8px',
  },
  erroTexto: { color: '#e53e3e', fontSize: '13px', textAlign: 'center' },
  sucessoIcon: { fontSize: '48px', textAlign: 'center', marginBottom: '16px' },
  sucessoTitulo: { textAlign: 'center', color: '#1a1a2e', marginBottom: '8px' },
  sucessoNumero: { textAlign: 'center', fontSize: '20px', fontWeight: '700', color: '#38a169' },
  sucessoInfo: { textAlign: 'center', color: '#666', margin: '4px 0' },
};

export default AbrirChamado;