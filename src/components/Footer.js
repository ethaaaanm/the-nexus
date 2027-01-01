import React from "react";
import { Link } from "react-router-dom";
import { SOCIALS } from "./socials";
import Wordmark from "../res/images/wordmark.svg";

const Footer = () => (
  <footer className="site-footer">
    <div className="wrap">
      <img src={Wordmark} alt="The Nexus" />
      <nav aria-label="Footer">
        {SOCIALS.map(({ name, url, Icon }) => (
          <a key={name} className="social-icon" href={url} aria-label={name} title={name}><Icon aria-hidden="true" /></a>
        ))}
      </nav>
      <p>Building a Christ-centered community through sport. © {new Date().getFullYear()} The Nexus League</p>
      <nav aria-label="More">
        <Link to="/admin">Scorekeepers</Link>
        <a href="/legacy/">Legacy mode</a>
      </nav>
    </div>
  </footer>
);

export default Footer;
