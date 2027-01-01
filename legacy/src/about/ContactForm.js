import { useState, React } from "react";

const ContactForm = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const subject = encodeURIComponent(formData.subject);
    const body = encodeURIComponent(`${formData.message}\n\n${formData.name}\n${formData.email}`);
    window.location.href = `mailto:contact.thenexusleague@gmail.com?subject=${subject}&body=${body}`;
  };

  return (
    <div className="contact-container">
      <h2 className="about-connect-title">Connect with Our Team</h2>
      <h5 className="about-connect-inquiries">Questions? Comments? Concerns? Reach out to our team and we'd love to help you out!</h5>
      
      <form className="about-connect-form" onSubmit={handleSubmit}>
      <div className="about-personal-info-row">
        <input
            type="text"
            name="name"
            placeholder="First & Last Name"
            value={formData.name}
            onChange={handleChange}
            required
            />
            <input
            type="email"
            name="email"
            placeholder="Email"
            value={formData.email}
            onChange={handleChange}
            required
            />
      </div>
        
        <input
          className="contact-subject-form"
          type="text"
          name="subject"
          placeholder="Subject"
          value={formData.subject}
          onChange={handleChange}
          required
        />
        <textarea
        className="contact-message-form"
          name="message"
          placeholder="Message..."
          rows="4"
          value={formData.message}
          onChange={handleChange}
          required
        />
        <button type="submit" className="contact-submit-button">Send</button>
      </form>
    </div>
  );
};

export default ContactForm;
