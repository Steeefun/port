//React imports
import { useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { GoogleReCaptchaProvider } from 'react-google-recaptcha-v3';

//Component imports
import { Sling as Hamburger } from 'hamburger-react';
import FlowingMenu from './component/FlowingMenu';
import LightPillar from "./component/LightPillar";
import TargetCursor from './component/TargetCursor';

//Page imports
import './App.css';
import Home from './pages/Home';
import About from './pages/About';
import Portfolio from './pages/Portfolio';
import Projects from './pages/Projects';
import Calendar from './pages/Calendar';
import Contact from './pages/contact/Contact';

//Asset imports
import Lines from './assets/lines.png';

export default function App() {
	const [isOpen, setOpen] = useState(false);
	const navItems = [
		{ link: '/', text: 'Home', image: Lines },
		{ link: '/about', text: 'About', image: Lines },
		{ link: '/portfolio', text: 'Portfolio', image: Lines },
		{ link: '/projects', text: 'Projects', image: Lines },
		{ link: '/calendar', text: 'Calendar', image: Lines },
		{ link: '/contact', text: 'Contact', image: Lines },
	];
	
	// You can then use the 'isOpen' state to control the visibility of your actual navigation menu
	return (
		<>
			<GoogleReCaptchaProvider reCaptchaKey={"6LcKsEEsAAAAAKNF6wHCBrk7hL_8llfC05QKGI_D"}>
	  			<TargetCursor 
					spinDuration={2}
					hideDefaultCursor
					parallaxOn
					hoverDuration={0.2}
				/>
				<div className="bgDiv">
					<LightPillar
						topColor="#5227FF"
						bottomColor="#FF9FFC"
						intensity={1}
						rotationSpeed={0.3}
						glowAmount={0.002}
						pillarWidth={3}
						pillarHeight={0.4}
						noiseIntensity={0.5}
						pillarRotation={25}
						interactive={false}
						mixBlendMode="screen"
						quality="high"
					/>
				</div>
				<div className="pageDiv">
					<BrowserRouter>
						{/* For whatever reason, the Hamburger and FlowingMenu components don't 
							play nice together in terms of corner alignment, so they must both
							be thrown into their own divs with custom CSS	
						*/}
						<div className="burger">
							<Hamburger size={48}
								duration={1}
								color="#50c850"
								rounded
								toggled={isOpen}
								toggle={setOpen}
								label="Show menu" // Accessibility label
							/>
						</div>
						<div className="burgerNav">
							{/* Toggle visibility based on isOpen state */}
							{isOpen && (
								<div className="menu-container">
									{/* Navigation */}
									<FlowingMenu items={navItems}
										speed={5}
										textColor="#646cff"
										bgColor="rgba(80,200,80,.25)"
										marqueeBgColor="#ffaf00"
										marqueeTextColor="#ffffff"
										borderColor="#50c850"
									/>
								</div>
							)}
						</div>
						
						{/* Routes */}
						<Routes>
							<Route path="/" element={<Home />} />
							<Route path="/about" element={<About />} />
							<Route path="/portfolio" element={<Portfolio />} />
							<Route path="/projects" element={<Projects />} />
							<Route path="/calendar" element={<Calendar />} />
							<Route path="/contact" element={<Contact />} />
						</Routes>
					</BrowserRouter>
				</div>
			</GoogleReCaptchaProvider>
		</>
	);
}
