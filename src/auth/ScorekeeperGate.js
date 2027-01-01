import React, { useState } from "react";
import { logIn, useIsScorekeeper } from "./scorekeeper";
import "./gate.css";

const messageFor = ({ code }) => {
  if (code === "auth/too-many-requests") return "Too many tries. Wait a few minutes and try again.";
  if (code === "auth/network-request-failed") return "Couldn't connect. Check your internet and try again.";
  if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found"].includes(code)) {
    return "That password isn't right.";
  }
  return "Something went wrong logging in. Try again.";
};

/** Shows its children only to the scorekeeper, and a password form to everyone else. */
const ScorekeeperGate = ({ children }) => {
  const isScorekeeper = useIsScorekeeper();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (isScorekeeper) return children;
  if (isScorekeeper === undefined) return <main className="gate" aria-busy="true"><p>Loading</p></main>;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await logIn(password);
    } catch (problem) {
      setError(messageFor(problem));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="gate">
      <form className="gate-form" onSubmit={handleSubmit}>
        <h1>Scorekeepers</h1>
        <label htmlFor="scorekeeper-password">League password</label>
        <input
          id="scorekeeper-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        {error && <p role="alert" className="gate-error">{error}</p>}
        <button type="submit" disabled={busy}>{busy ? "Logging in" : "Log in"}</button>
      </form>
    </main>
  );
};

export default ScorekeeperGate;
