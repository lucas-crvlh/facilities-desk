import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login           from './pages/Login';
import AtivarConta     from './pages/AtivarConta';
import EsqueciSenha    from './pages/EsqueciSenha';
import RedefinirSenha  from './pages/RedefinirSenha';
import Dashboard       from './pages/Dashboard';
import AbrirChamado    from './pages/AbrirChamado';
import DetalhesChamado from './pages/DetalhesChamado';
import Ambientes       from './pages/Ambientes';
import Relatorios      from './pages/Relatorios';
import PrivateRoute    from './components/PrivateRoute';
import Convites from './pages/Convites';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rotas públicas */}
        <Route path="/login"                   element={<Login />} />
        <Route path="/ativar/:token"           element={<AtivarConta />} />
        <Route path="/esqueci-senha"           element={<EsqueciSenha />} />
        <Route path="/redefinir-senha/:token"  element={<RedefinirSenha />} />
        <Route path="/chamado/:qr_id"          element={<AbrirChamado />} />

        {/* Rotas privadas */}
        <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/chamados/:id" element={<PrivateRoute><DetalhesChamado /></PrivateRoute>} />
        <Route path="/ambientes"   element={<PrivateRoute><Ambientes /></PrivateRoute>} />
        <Route path="/relatorios"  element={<PrivateRoute><Relatorios /></PrivateRoute>} />
        <Route path="/convites" element={<PrivateRoute><Convites /></PrivateRoute>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;