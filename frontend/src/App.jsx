import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Predict from "./pages/Predict";
import DoctorDashboard from "./pages/DoctorDashboard";
import PatientDashboard from "./pages/PatientDashboard";

function App() {
  const token = localStorage.getItem("token");

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/predict"
          element={token ? <Predict /> : <Navigate to="/login" />}
        />
        <Route
         path="/doctor"
         element={token ? <DoctorDashboard /> : <Navigate to="/login" />}
        />
        <Route
          path="/dashboard"
          element={token ? <PatientDashboard /> : <Navigate to="/login" />}
        />
      </Routes>
      <div className="glow-bg"></div>
    </Router>
  );
}

export default App;