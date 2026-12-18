
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  demoDeliveryAgents,
  getDashboardPath
} from "../utils/foodWorkflow.js";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();

    const users = JSON.parse(localStorage.getItem("foodUsers") || "[]");
    const user = [...users, ...demoDeliveryAgents].find(
      u => u.email === email && u.password === password
    );

    if (!user) {
      setError("Invalid email or password. Please try again.");
      return;
    }

    localStorage.setItem("foodUser", JSON.stringify(user));
    navigate(getDashboardPath(user.role));
  }

  return (
    <div className="form-container">
      <h2>Welcome Back</h2>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-message error" role="alert">{error}</p>}
        <input type="email" placeholder="Email" required
          value={email} onChange={e => setEmail(e.target.value)} />
        <input type="password" placeholder="Password" required
          value={password} onChange={e => setPassword(e.target.value)} />
        <button className="btn" type="submit">Login</button>
      </form>
      <p className="demo-login-hint">
        Demo courier login: <strong>asha@foodbridge.demo</strong> / <strong>demo123</strong>
      </p>
    </div>
  );
}
