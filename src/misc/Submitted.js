import React from "react";
import { Link } from "react-router-dom";

const SubmittedPage = () => (
  <main className="wrap page">
    <div>
      <h1>Message sent</h1>
      <p className="note">Thanks for reaching out. We'll get back to you as soon as we can.</p>
      <div className="actions"><Link className="action main" to="/">Back to home</Link></div>
    </div>
  </main>
);

export default SubmittedPage;
