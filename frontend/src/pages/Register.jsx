
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  demoDeliveryAgents,
  getDashboardPath
} from "../utils/foodWorkflow.js";
import { api, getApiErrorMessage, toUiRole } from "../utils/api.js";

export default function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedRole = searchParams.get("role");
  const initialRole = ["donor", "recipient", "deliveryAgent"].includes(requestedRole)
    ? requestedRole
    : "donor";
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "", email: "", password: "", role: initialRole
  });

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (demoDeliveryAgents.some(agent =>
      agent.email.toLowerCase() === form.email.trim().toLowerCase()
    )) {
      setError("This demo courier email is reserved. Please choose another email.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.post("/api/users/register", {
        ...form,
        role: form.role === "deliveryAgent"
          ? "DELIVERY_AGENT"
          : form.role.toUpperCase()
      });
      const user = {
        ...response.data,
        role: toUiRole(response.data.role)
      };

      localStorage.setItem("foodUser", JSON.stringify(user));
      navigate(getDashboardPath(user.role));
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Unable to register. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="form-container">
      <h2>Create Account</h2>
      <form onSubmit={handleSubmit} aria-busy={isSubmitting}>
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

        <button className="btn" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating account..." : "Register"}
        </button>
      </form>
    </div>
  );
}
