
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  demoDeliveryAgents,
  getDashboardPath
} from "../utils/foodWorkflow.js";
import { api, getApiErrorMessage, toUiRole } from "../utils/api.js";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const demoUser = demoDeliveryAgents.find(
      u => u.email === email && u.password === password
    );

    if (demoUser) {
      localStorage.setItem("foodUser", JSON.stringify(demoUser));
      navigate(getDashboardPath(demoUser.role));
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.post("/api/users/login", {
        email,
        password
      });
      const user = {
        ...response.data,
        role: toUiRole(response.data.role)
      };

      if (!["donor", "recipient", "deliveryAgent"].includes(user.role)) {
        setError("This account has an unsupported role.");
        return;
      }

      localStorage.setItem("foodUser", JSON.stringify(user));
      navigate(getDashboardPath(user.role));
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Unable to log in. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="form-container">
      <h2>Welcome Back</h2>
      <form onSubmit={handleSubmit} aria-busy={isSubmitting}>
        {error && <p className="form-message error" role="alert">{error}</p>}
        <input type="email" placeholder="Email" required
          value={email} onChange={e => setEmail(e.target.value)} />
        <input type="password" placeholder="Password" required
          value={password} onChange={e => setPassword(e.target.value)} />
        <button className="btn" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Logging in..." : "Login"}
        </button>
      </form>
      <p className="demo-login-hint">
        Demo courier login: <strong>asha@foodbridge.demo</strong> / <strong>demo123</strong>
      </p>
      <p className="demo-login-hint">
        Demo couriers are local-only. To appear in recipient reservations,{" "}
        <Link to="/register?role=deliveryAgent">register a delivery-agent account</Link>.
      </p>
    </div>
  );
}
