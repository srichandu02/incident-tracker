import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import IncidentList from './pages/IncidentList.jsx';
import CreateIncident from './pages/CreateIncident.jsx';
import IncidentDetail from './pages/IncidentDetail.jsx';
import Dashboard from './pages/Dashboard.jsx';
import NotFound from './pages/NotFound.jsx';

function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<IncidentList />} />
          <Route path="/new" element={<CreateIncident />} />
          <Route path="/incidents/:id" element={<IncidentDetail />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  );
}

export default App;
