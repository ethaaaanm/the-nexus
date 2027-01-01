import React from "react";
import { Link } from "react-router-dom";
import art from "../res/images/welcome.webp";
import smallArt from "../res/images/welcome_small.webp";

const REGISTER_URL = "https://forms.gle/z83x9zu8HueUa4Bs6";

/** The league's original welcome banner. The title is part of the artwork. `nextYear` is set between seasons. */
const Banner = ({ nextYear }) => (
  <section className="banner">
    <h1>
      <picture>
        <source media="(max-width: 600px)" srcSet={smallArt} />
        <img src={art} alt="Welcome to The Nexus" />
      </picture>
    </h1>
    <div className="banner-text">
      <p>We strive to build a fun, welcoming, Christ-like community and create an excuse to hang out and play all summer long.</p>
      <div className="actions">
        <a className="action main" href={REGISTER_URL}>{nextYear ? `Register for May ${nextYear}` : "Register today"}</a>
        <Link className="action" to="/about">Learn more</Link>
      </div>
    </div>
  </section>
);

export default Banner;
