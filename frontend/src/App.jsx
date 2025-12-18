import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import InterviewCoachPage from "./pages/InterviewCoachPage";


function App() {
  return (
    <Router>
      <div style={{ padding: "16px", fontFamily: "sans-serif" }}>
        <header style={{ marginBottom: "16px" }}>
          <h1>TechHire Intelligence</h1>
          <nav style={{ display: "flex", gap: "8px" }}>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/interview">Interview Coach</Link>
          </nav>
        </header>

        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/interview" element={<InterviewCoachPage />} />
          <Route path="*" element={<LoginPage />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
