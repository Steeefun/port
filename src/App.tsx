import { useState } from 'react';
//import reactLogo from './assets/react.svg'
//import viteLogo from '/vite.svg'
import { Sling as Hamburger } from 'hamburger-react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import LightPillar from "./component/LightPillar";
import DecryptedText from "./component/DecryptedText";

//Component imports
import './App.css';
import Home from './pages/Home';
import About from './pages/About';
import Portfolio from './pages/Portfolio';
import Projects from './pages/Projects';
import Calendar from './pages/Calendar';
import Contact from './pages/contact/Contact';

export default function App() {
	const [isOpen, setOpen] = useState(false);
	
	// You can then use the 'isOpen' state to control the visibility of your actual navigation menu
	return (
		<>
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
			<br/>
			<div className="pageDiv">
				<BrowserRouter>
					<div className="menu">
						<Hamburger size={48}
							duration={1}
							color="#50c850"
							rounded
							toggled={isOpen}
							toggle={setOpen}
							label="Show menu" // Accessibility label
						/>
						{/* Example of a menu that toggles visibility based on isOpen state */}
						{isOpen && (
							<div className="menu-container">
							
								{/* Navigation */}
								<nav>
									<NavLink to="/"	style={({isActive}) => ({color: isActive ? "#ffaf00" : "#646cff"})}><DecryptedText text="Home"/></NavLink><br />
									<NavLink to="/about" style={({isActive}) => ({color: isActive ? "#ffaf00" : "#646cff"})}><DecryptedText text="About"/></NavLink><br />
									<NavLink to="/portfolio" style={({isActive}) => ({color: isActive ? "#ffaf00" : "#646cff"})}><DecryptedText text="Portfolio"/></NavLink><br />
									<NavLink to="/projects" style={({isActive}) => ({color: isActive ? "#ffaf00" : "#646cff"})}><DecryptedText text="Projects"/></NavLink><br />
									<NavLink to="/calendar" style={({isActive}) => ({color: isActive ? "#ffaf00" : "#646cff"})}><DecryptedText text="Calendar"/></NavLink><br />
									<NavLink to="/contact" style={({isActive}) => ({color: isActive ? "#ffaf00" : "#646cff"})}><DecryptedText text="Contact"/></NavLink><br />
								</nav>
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
		</>
	);
}
