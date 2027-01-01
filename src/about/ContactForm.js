import React from "react";

const ContactForm = () => (
  <form className="contact-form" target="_blank" action="https://formsubmit.co/contact.thenexusleague@gmail.com" method="POST">
    <input type="hidden" name="_blacklist" value="spammy pattern, banned term, phrase" />
    <input type="hidden" name="_captcha" value="false" />
    <input type="hidden" name="_next" value="https://thenexusleague.ca/submitted" />
    <div className="pair">
      <label className="field">Name<input type="text" name="name" autoComplete="name" required /></label>
      <label className="field">Email<input type="email" name="email" autoComplete="email" required /></label>
    </div>
    <label className="field">Subject<input type="text" name="subject" required /></label>
    <label className="field">Message<textarea name="message" rows="5" required /></label>
    <button type="submit" className="submit">Send message</button>
  </form>
);

export default ContactForm;
