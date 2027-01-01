import React from "react";
import SportRules from "./SportRules";
import ContactForm from "./ContactForm";
import { SOCIALS } from "../components/socials";
import shield from "../res/images/ic_nexus_shield.svg";
import trophy from "../res/images/trophy_tall.webp";
import photo from "../res/images/team_photo.webp";
import smallPhoto from "../res/images/team_photo_small.webp";

const About = () => (
  <>
    <section className="hero about-hero">
      <picture>
        <source media="(max-width: 600px)" srcSet={smallPhoto} />
        <img className="hero-photo" src={photo} alt="Players in black jerseys standing arm in arm" />
      </picture>
      <div className="wrap">
        <h1>Creating a Christ-centered community through sport</h1>
        <p className="hero-note">
          A nexus is a point that connects people and ideas. Our league is that place for players:
          somewhere to meet, play together and belong.
        </p>
      </div>
    </section>
    <main className="wrap page">
      <section id="rules" className="format">
        <p className="eyebrow">Format breakdown</p>
        <h2 className="heading big-heading">Four sports. Four teams. One champion.</h2>
        <img src={shield} alt="The Nexus shield" width="170" height="200" />
        <div className="rules-list">
          {["Softball", "Basketball", "Ultimate Frisbee", "Volleyball"].map((sport) => <SportRules key={sport} sport={sport} />)}
        </div>
      </section>
      <section className="verse">
        <img src={trophy} alt="Players cheer as a teammate lifts the championship trophy" width="900" height="900" />
        <blockquote>
          So in Christ we, though many, form one body, and each member belongs to all the others.
          <cite>Romans 12:5</cite>
        </blockquote>
      </section>
      <section id="contact" className="about-columns">
        <div>
          <h2 className="heading big-heading">Connect with our team</h2>
          <p className="note">Questions, comments or concerns? Reach out and we'd love to help.</p>
          <div className="contact-links">
            {SOCIALS.map(({ name, handle, url, Icon }) => (
              <a key={name} href={url} aria-label={`${name}: ${handle}`}><Icon aria-hidden="true" />{handle}</a>
            ))}
          </div>
          <p className="note">We count visits to this site without using cookies or tracking who you are.</p>
        </div>
        <ContactForm />
      </section>
    </main>
  </>
);

export default About;
