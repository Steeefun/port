import React, { useEffect, useCallback } from 'react';
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3';
import axios from "axios";

const Contact = () => {
  const fetchAPI = async () => {
  	const response = await axios.get("http://localhost:8080/verify-recaptcha");
	console.log(response.data);
  }

  useEffect(() => {
  	fetchAPI();
  },[]);

  const { executeRecaptcha } = useGoogleReCaptcha();

  const validateToken = async (token: string) => {
  	console.log("token is: " + token);
  	const response = await fetch("http://localhost:8080/verify-recaptcha", {
  		method: 'POST',
  		headers: {
  			'Content-Type': 'application/json',
  		},
		body: JSON.stringify({ token, }),
	});
	console.log(response.json());
//    try {
//      const response = await fetch('http://localhost:8080/verify-recaptcha', { // Your backend API endpoint
//        method: 'POST',
//        headers: {
//          'Content-Type': 'application/json',
//        },
//        body: JSON.stringify({ token, /* other form data */ }),
//      });
//
//      const data = await response.json();
//      console.log('Backend verification result:', data);
//      // Handle backend response (e.g., success, bot, etc.)
//    } catch (error) {
//      console.error('Error sending token to backend:', error);
//    }
  };

  const handleFormSubmit = useCallback(async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!executeRecaptcha) {
      console.log('Execute recaptcha not yet available');
      return;
    }

    // Get the reCAPTCHA token for a specific action (e.g., 'signup')
    const token = await executeRecaptcha('email');
    //console.log('reCAPTCHA token:', token);

    // Send the token to your backend for verification
    validateToken(token);
  }, [executeRecaptcha]);
  
  return (
    <form onSubmit={handleFormSubmit}>
	  <div className="cursor-target">
  	  <label htmlFor="name">Name:</label><br/>
        <input
          type="text"
          id="name"
          name="name"
          placeholder="Enter your name"
        />
	  </div>
	  <div className="cursor-target">
        <label htmlFor="email">Email:</label><br/>
        <input
          type="email"
          id="email"
          name="email"
          placeholder="Enter your email"
        />
	  </div>
	  <div className="cursor-target">
        <label htmlFor="message">Message:</label><br/>
        <textarea
          id="message"
          name="message"
          placeholder="Write your message here"
        />
	  </div>
      <div className="cursor-target">
          <button className="btn btn-eva" type="submit">Send Message</button>
      </div>
    </form>
	
  );
};

export default Contact;

