import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api';

function Dashboard() {
  const navigate = useNavigate();
  const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');
  const [chamados, setChamados] = useState([]);
  const [ambientes, setAmbientes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      const [resChamados, resAmbientes] = await Promise.all([
        api.get('/chamados/'),
        api.get('/ambientes/'),
      ]);
      setChamados(resChamados.data);
      setAmbientes(resAmbientes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    navigate('/login');
  };

  const statusCor = {
    aberto: '#e53e3e',
    em_andamento: '#dd6b20',
    aguardando: '#d69e2e',
    resolvido: '#38a169',
    cancelado: '#718096',
  };

  const prioridadeCor = {
    critica: '#e53e3e',
    alta: '#dd6b20',
    media: '#d69e2e',
    baixa: '#38a169',
  };

  if (loading) return <div style={styles.loading}>Carregando...</div>;

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.titulo}>Elus Facilities</h1>
          <p style={styles.subtitulo}>Olá, {usuario.nome} · {usuario.role}</p>
        </div>
        <button onClick={logout} style={styles.botaoLogout}>Sair</button>
      </div>

      {/* Cards de resumo */}
      <div style={styles.cards}>
        <div style={styles.card}>
          <p style={styles.cardNumero}>{chamados.length}</p>
          <p style={styles.cardLabel}>Total de Chamados</p>
        </div>
        <div style={styles.card}>
          <p style={styles.cardNumero}>
            {chamados.filter(c => c.status === 'aberto').length}
          </p>
          <p style={styles.cardLabel}>Abertos</p>
        </div>
        <div style={styles.card}>
          <p style={styles.cardNumero}>
            {chamados.filter(c => c.status === 'em_andamento').length}
          </p>
          <p style={styles.cardLabel}>Em Andamento</p>
        </div>
        <div style={styles.card}>
          <p style={styles.cardNumero}>{ambientes.length}</p>
          <p style={styles.cardLabel}>Ambientes</p>
        </div>
      </div>

      {/* Lista de chamados */}
      <div style={styles.secao}>
        <h2 style={styles.secaoTitulo}>Chamados Recentes</h2>
        {chamados.length === 0 ? (
          <p style={styles.vazio}>Nenhum chamado encontrado.</p>
        ) : (
          chamados.map((c) => (
            <div key={c.id} style={styles.chamadoCard}>
              <div style={styles.chamadoHeader}>
                <span style={styles.chamadoTitulo}>#{c.id} — {c.titulo}</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <span style={{
                    ...styles.badge,
                    backgroundColor: prioridadeCor[c.prioridade] + '22',
                    color: prioridadeCor[c.prioridade],
                  }}>
                    {c.prioridade}
                  </span>
                  <span style={{
                    ...styles.badge,
                    backgroundColor: statusCor[c.status] + '22',
                    color: statusCor[c.status],
                  }}>
                    {c.status}
                  </span>
                </div>
              </div>
              <p style={styles.chamadoInfo}>
                {c.nome_solicitante} · {new Date(c.aberto_em).toLocaleString('pt-BR')}
              </p>
              {c.sla_vencido && (
                <p style={styles.slaVencido}>⚠️ SLA Vencido</p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

const styles = {
  container: { maxWidth: '900px', margin: '0 auto', padding: '24px' },
  loading: { textAlign: 'center', padding: '40px', fontSize: '18px' },
  header: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: '32px',
  },
  titulo: { fontSize: '24px', color: '#1a1a2e', margin: 0 },
  subtitulo: { color: '#666', margin: '4px 0 0', fontSize: '14px' },
  botaoLogout: {
    padding: '8px 16px', backgroundColor: '#e53e3e',
    color: '#fff', border: 'none', borderRadius: '8px',
    cursor: 'pointer', fontWeight: '600',
  },
  cards: {
    display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '16px', marginBottom: '32px',
  },
  card: {
    backgroundColor: '#fff', padding: '20px', borderRadius: '12px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)', textAlign: 'center',
  },
  cardNumero: { fontSize: '32px', fontWeight: '700', color: '#1a1a2e', margin: 0 },
  cardLabel: { color: '#666', margin: '4px 0 0', fontSize: '13px' },
  secao: {
    backgroundColor: '#fff', borderRadius: '12px',
    padding: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
  },
  secaoTitulo: { fontSize: '18px', color: '#1a1a2e', marginTop: 0, marginBottom: '16px' },
  vazio: { color: '#999', textAlign: 'center', padding: '20px' },
  chamadoCard: {
    padding: '16px', borderRadius: '8px',
    border: '1px solid #f0f0f0', marginBottom: '12px',
  },
  chamadoHeader: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: '4px',
  },
  chamadoTitulo: { fontWeight: '600', color: '#1a1a2e', fontSize: '15px' },
  chamadoInfo: { color: '#888', fontSize: '13px', margin: 0 },
  badge: { padding: '2px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' },
  slaVencido: { color: '#e53e3e', fontSize: '13px', margin: '4px 0 0', fontWeight: '600' },
};

export default Dashboard;