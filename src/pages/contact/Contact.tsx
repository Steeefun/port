import React, { useRef } from 'react';
import emailjs from '@emailjs/browser';
import './Contact.css';

const Contact: React.FC = () => {
  const formRef = useRef<HTMLFormElement>(null);

  const sendEmail = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
	
	if(formRef.current)
	{
	  const service = import.meta.env.VITE_EMAILJS_SERVICE;
	  const template = import.meta.env.VITE_EMAILJS_TEMPLATE;
	  const public_key = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
	  emailjs
	  	.sendForm(service, template, formRef.current, {
		  publicKey: public_key,
		})
		.then(
		  () => {
			console.log('SUCCESS!');
			alert('Email Sent!');
		  },
		  (error) => {
			console.log('FAILED...', error.text);
			alert('Email Failed!');
  		  },
  		);
	}
  };

  return (
  	<>
      <h1>Contact Me</h1>
      <form className="form-group" ref={formRef} onSubmit={sendEmail}>
        <label>Name</label><br/>
        <input className="cursor-target" type="text" name="name" required/>
        <label>Email</label><br/>
        <input className="cursor-target" type="email" name="email" required/>
        <label>Message</label><br/>
        <textarea className="cursor-target" name="message" required/>
  		<button className="cursor-target btn btn-eva" type="submit">Send Message</button>
      </form>
	</>
  );
};

export default Contact;
