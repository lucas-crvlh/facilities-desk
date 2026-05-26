import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Cadastro from './pages/Cadastro';
import ConfirmarEmail from './pages/ConfirmarEmail';
import EsqueciSenha from './pages/EsqueciSenha';
import RedefinirSenha from './pages/RedefinirSenha';
import Dashboard from './pages/Dashboard';
import AbrirChamado from './pages/AbrirChamado';
import DetalhesChamado from './pages/DetalhesChamado';
import Ambientes from './pages/Ambientes';
import PrivateRoute from './components/PrivateRoute';
import Relatorios from './pages/Relatorios';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
  path="/relatorios"
  element={
    <PrivateRoute>
      <Relatorios />
    </PrivateRoute>
  }
/>
        <Route path="/login" element={<Login />} />
        <Route path="/cadastro" element={<Cadastro />} />
        <Route path="/cadastro/:qr_id" element={<Cadastro />} />
        <Route path="/confirmar-email/:token" element={<ConfirmarEmail />} />
        <Route path="/esqueci-senha" element={<EsqueciSenha />} />
        <Route path="/redefinir-senha/:token" element={<RedefinirSenha />} />
        <Route path="/chamado/:qr_id" element={<AbrirChamado />} />
        <Route
          path="/dashboard"
          element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/chamados/:id"
          element={
            <PrivateRoute>
              <DetalhesChamado />
            </PrivateRoute>
          }
        />
        <Route
          path="/ambientes"
          element={
            <PrivateRoute>
              <Ambientes />
            </PrivateRoute>
          }
        />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;