import { useState } from 'react';
//import reactLogo from './assets/react.svg'
//import viteLogo from '/vite.svg'
import './App.css';
import Home from './pages/Home';
import About from './pages/About';
import Contact from './pages/Contact';
import { Sling as Hamburger } from 'hamburger-react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';

function App() {
  const [isOpen, setOpen] = useState(false);
	
	// You can then use the 'isOpen' state to control the visibility of your actual navigation menu
	return (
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
							<Link to="/">Home</Link><br />
							<Link to="/about">About</Link><br />
							<Link to="/contact">Contact</Link>
						</nav>
					</div>
				)}
			</div>
			
			{/* Routes */}
			<Routes>
				<Route path="/" element={<Home />} />
				<Route path="/about" element={<About />} />
				<Route path="/contact" element={<Contact />} />
			</Routes>
		</BrowserRouter>
	);
}

export default App
