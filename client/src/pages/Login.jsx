import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/style.css";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [toastMsg, setToastMsg] = useState("");

  const navigate = useNavigate();

  const toast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3000);
  };

  const handleLogin = (e) => {
    if (e) e.preventDefault();
    const u = username.trim();
    const p = password.trim();

    if (u === "admin" && p === "admin123") {
      navigate("/admin");
    } else if (u === "user" && p === "user123") {
      navigate("/quiz");
    } else {
      toast("Invalid credentials. Try again.");
    }
  };

  return (
    <div>
      <span className="corner-mark">◈</span>

      <div className="stage">
        <div className="card">
          <div className="card-header">
            <div className="header-label">Assessment Platform</div>
            <div className="header-title">QuizFlow</div>
            <div className="header-subtitle">
              Enter your credentials to continue
            </div>
            <div className="header-deco">Q</div>
          </div>

          <form className="card-body" onSubmit={handleLogin}>
            <div className="input-group">
              <label htmlFor="login-username">Username</label>
              <input
                id="login-username"
                type="text"
                placeholder="Enter username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div className="input-group">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ marginTop: "8px" }}
            >
              ↳ Sign In
            </button>

            <div className="cred-box">
              <p>
                <strong>Admin</strong> → admin / admin123<br />
                <strong>User</strong> → user / user123
              </p>
            </div>
          </form>
        </div>
      </div>

      {toastMsg && <div className="toast">✕ {toastMsg}</div>}
    </div>
  );
}

export default Login;
