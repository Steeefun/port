const express = require("express");
const app = express();
const cors = require("cors");
const corsOptions = {
	origin: ["http://localhost:5173"],
};

app.use(cors(corsOptions));

app.get("/hello", (req, res) => {
	res.json({ message: "Hello world" });
});

const RERCAPTCHA_SECRET_KEY = '6LcKsEEsAAAAAG-JdUK7ZCi6pM2aGfonIThWvsnR';

app.post("/verify-recaptcha", async (req, res) => {
	const token = req.body;

	const verificationUrl = `https://www.google.com{RECAPTCHA_SECRET_KEY}&response=${token}`;
	res.send({ token });
});

//const RECAPTCHA_SECRET_KEY = '6LcKsEEsAAAAAG-JdUK7ZCi6pM2aGfonIThWvsnR';
//
//app.post('/verify-recaptcha', async (req, res) => {
//    const token = req.body.recaptchaResponse;
//
//    // Send a POST request to Google's verification API
//    const verificationUrl = `https://www.google.com{RECAPTCHA_SECRET_KEY}&response=${token}`;
//
//    try {
//        const response = await fetch(verificationUrl, {
//            method: 'POST',
//        });
//        const data = await response.json();
//
//        if (data.success && data.score >= 0.5) { // Check for success and a minimum score
//            // reCAPTCHA verification successful, process the form
//            console.log('Verification successful. Score:', data.score);
//            res.send('Form submitted successfully! Human detected.');
//        } else {
//            // reCAPTCHA verification failed
//            console.log('Verification failed. Score:', data.score, 'Errors:', data['error-codes']);
//            res.status(400).send('reCAPTCHA verification failed. Bot suspected.');
//        }
//    } catch (error) {
//        console.error('Error during reCAPTCHA verification:', error);
//        res.status(500).send('Internal server error.');
//    }
//});

app.listen(8080, () => {
	console.log("Server started on port 8080");
});
