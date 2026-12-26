import { Routes, Route } from 'react-router-dom';

import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Incidents from './pages/Incidents.jsx';
import IncidentDetail from './pages/IncidentDetail.jsx';
import Postmortem from './pages/Postmortem.jsx';
import Postmortems from './pages/Postmortems.jsx';
import Services from './pages/Services.jsx';
import ServiceDetail from './pages/ServiceDetail.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <Routes>

      {/* Public authentication page */}
      <Route
        path="/login"
        element={<Login />}
      />

      {/* All workspace pages require authentication */}
      <Route element={<ProtectedRoute />}>

        {/* Existing sidebar and top bar */}
        <Route element={<Layout />}>

          <Route
            path="/"
            element={<Dashboard />}
          />

          <Route
            path="/incidents"
            element={<Incidents />}
          />

          <Route
            path="/incidents/:id"
            element={<IncidentDetail />}
          />

          <Route
            path="/incidents/:id/postmortem"
            element={<Postmortem />}
          />

          <Route
            path="/postmortems"
            element={<Postmortems />}
          />

          <Route
            path="/services"
            element={<Services />}
          />

          <Route
            path="/services/:id"
            element={<ServiceDetail />}
          />

          <Route
            path="*"
            element={<NotFound />}
          />

        </Route>

      </Route>

    </Routes>
  );
}
