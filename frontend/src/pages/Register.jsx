
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  demoDeliveryAgents,
  getDashboardPath
} from "../utils/foodWorkflow.js";

export default function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedRole = searchParams.get("role");
  const initialRole = ["donor", "recipient", "deliveryAgent"].includes(requestedRole)
    ? requestedRole
    : "donor";
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "", email: "", password: "", role: initialRole
  });

  function handleSubmit(e) {
    e.preventDefault();

    const users = JSON.parse(localStorage.getItem("foodUsers") || "[]");

    if (users.some(user => user.email === form.email) ||
      demoDeliveryAgents.some(agent => agent.email === form.email)) {
      setError("This email is already registered. Please log in instead.");
      return;
    }

    users.push(form);
    localStorage.setItem("foodUsers", JSON.stringify(users));
    localStorage.setItem("foodUser", JSON.stringify(form));

    navigate(getDashboardPath(form.role));
  }

  return (
    <div className="form-container">
      <h2>Create Account</h2>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-message error" role="alert">{error}</p>}
        <input placeholder="Full Name" required
          value={form.name}
          onChange={e => setForm(current => ({...current, name:e.target.value}))} />
        <input type="email" placeholder="Email" required
          value={form.email}
          onChange={e => setForm(current => ({...current, email:e.target.value}))} />
        <input type="password" placeholder="Password" required
          value={form.password}
          onChange={e => setForm(current => ({...current, password:e.target.value}))} />

        <select value={form.role}
          onChange={e => setForm(current => ({...current, role:e.target.value}))}>
          <option value="donor">Donor</option>
          <option value="recipient">Recipient</option>
          <option value="deliveryAgent">Delivery Agent</option>
        </select>

        <button className="btn" type="submit">Register</button>
      </form>
    </div>
  );
}
