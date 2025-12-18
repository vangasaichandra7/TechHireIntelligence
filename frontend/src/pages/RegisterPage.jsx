import { useState } from "react";
import { registerUser } from "../api";

export default function RegisterPage() {
  const [name, setName] = useState("Sai");
  const [email, setEmail] = useState("newstudent@example.com");
  const [password, setPassword] = useState("123456");
  const [role, setRole] = useState("student");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleRegister(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const data = await registerUser({ name, email, password, role });
      setMessage(`Registered: ${data.email} as ${data.role}`);
    } catch (err) {
      setError(err.response?.data?.detail || "Registration failed");
    }
  }

  return (
    <div style={{ maxWidth: "400px" }}>
      <h2>Register</h2>
      <form onSubmit={handleRegister} style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <label>
          Name:
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            style={{ width: "100%" }}
          />
        </label>

        <label>
          Email:
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ width: "100%" }}
          />
        </label>

        <label>
          Password:
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ width: "100%" }}
          />
        </label>

        <label>
          Role:
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            style={{ width: "100%" }}
          >
            <option value="student">Student</option>
            <option value="placement_cell">Placement Cell</option>
            <option value="recruiter">Recruiter</option>
          </select>
        </label>

        <button type="submit">Register</button>

        {message && <p style={{ color: "green" }}>{message}</p>}
        {error && <p style={{ color: "red" }}>{error}</p>}
      </form>
    </div>
  );
}
