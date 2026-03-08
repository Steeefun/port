import React, { useRef } from 'react';
import emailjs from '@emailjs/browser';

const Contact: React.FC = () => {
  const formRef = useRef<HTMLFormElement>(null);

  const sendEmail = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
	
	if(formRef.current)
	{
	  const service = import.meta.env.VITE_EMAILJS_SERVICE;
	  const template = import.meta.env.VITE_EMAILJS_TEMPLATE;
	  const public_key = "trash";//import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
	  emailjs
	  	.sendForm(service, template, formRef.current, {
		  publicKey: public_key,
		})
		.then(
		  () => {
			console.log('SUCCESS!');
		  },
		  (error) => {
			console.log('FAILED...', error.text);
			console.log(service);
			console.log(template);
			console.log(public_key);
  		  },
  		);
	}
  };

  return (
    <form ref={formRef} onSubmit={sendEmail}>
      <label>Name</label><br/>
	  <div className="cursor-target">
      	<input type="text" name="name" />
	  </div>
      <label>Email</label><br/>
	  <div className="cursor-target">
      	<input type="email" name="email" />
	  </div>
      <label>Message</label><br/>
	  <div className="cursor-target">
      	<textarea name="message" />
	  </div>
	  <div className="cursor-target">
		<button className="btn btn-eva" type="submit">Send Message</button>
	  </div>
    </form>
  );
};

export default Contact;
