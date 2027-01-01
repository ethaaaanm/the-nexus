import React from "react";
import { Link } from "react-router-dom";

const ErrorPage = () => (
  <main className="wrap page">
    <div>
      <h1>Page not found</h1>
      <p className="note">You got crossed up. There's nothing at this address.</p>
      <div className="actions"><Link className="action main" to="/">Back to home</Link></div>
    </div>
  </main>
);

export default ErrorPage;
