// src/ContactUs.tsx
import React, { useState } from "react";
//import {
//   GoogleReCaptchaProvider
//} from 'react-google-recaptcha-v3';
import './Contact.css';


const Contact: React.FC = () => {
  // State to store form data
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });

  // State for errors
  const [error, setError] = useState<string>("");

  // Handle form input changes
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Basic validation
    if (!formData.name || !formData.email || !formData.message) {
      setError("Please fill in all fields.");
      return;
    }

    // Handle form submission (e.g., send the data to a server)
    console.log("Form Submitted:", formData);
    setError(""); // Clear error if submission is successful
    alert("Thank you for contacting us. We'll get back to you soon!");

    // Reset form fields
    setFormData({
      name: "",
      email: "",
      message: "",
    });
  };

  return (
    <>
	  {
	  	/*
//	  <GoogleReCaptchaProvider reCaptchaKey="6LcKsEEsAAAAAKNF6wHCBrk7hL_8llfC05QKGI_D">
//	  </GoogleReCaptchaProvider>
  		*/
	  }
      <h1>Contact Us</h1>
      {error && <p className="error">{error}</p>}
      <form onSubmit={handleSubmit}>
        <label htmlFor="name">Name:</label>
        <input
          type="text"
          id="name"
          name="name"
          placeholder="Enter your name"
          value={formData.name}
          onChange={handleChange}
        />
		<br/>

        <label htmlFor="email">Email:</label>
        <input
          type="email"
          id="email"
          name="email"
          placeholder="Enter your email"
          value={formData.email}
          onChange={handleChange}
        />
		<br/>

        <label htmlFor="message">Message:</label>
        <textarea
          id="message"
          name="message"
          placeholder="Write your message here"
          value={formData.message}
          onChange={handleChange}
        />
		<br/>
		<div className="cursor-target">
			<button className="btn btn-eva" type="submit">Send Message</button>
		</div>
      </form>
    </>
  );
};

export default Contact;

