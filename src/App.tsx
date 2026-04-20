//React imports
import { useState, useRef, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

//Component imports
import { Sling as Hamburger } from 'hamburger-react';
import FlowingMenu from './component/FlowingMenu';
import LightPillar from "./component/LightPillar";
import TargetCursor from './component/TargetCursor';
import TransitionOverlay from './component/TransitionOverlay';

//Page imports
import './App.css';
import PageLayout from './component/PageLayout';
import Home from './pages/Home';
import About from './pages/About';
import Projects from './pages/projects/Projects';
import Calendar from './pages/Calendar';
import Contact from './pages/Contact';

//Asset imports
import Lines from './assets/lines.png';

function PageWrapper({ children, centered = false }: {
    children: React.ReactNode,
    centered?: boolean,
}) {
    const [overlayPlaying, setOverlayPlaying] = useState(true);

    return (
        <>
            <TransitionOverlay
                playing={overlayPlaying}
                onComplete={() => setOverlayPlaying(false)}
            />
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: overlayPlaying ? 0 : 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                style={{ width: '100%', flex: 1, display: 'flex', flexDirection: 'column' }}
            >
                <div style={{
                    margin: centered ? 'auto' : '0',
                    width: '100%',
                    height: centered ? 'auto' : '100%',
                }}>
                    {children}
                </div>
            </motion.div>
        </>
    );
}

function AnimatedRoutes() {
	const location = useLocation();

	return (
	<AnimatePresence mode="wait">
		{/* Routes */}
		<Routes location={location} key={location.pathname}>
			<Route path="/" element={<PageWrapper centered><Home /></PageWrapper>} />
			<Route path="/about" element={<PageWrapper><About /></PageWrapper>} />
			<Route path="/projects" element={<PageWrapper><Projects /></PageWrapper>} />
			<Route path="/calendar" element={<PageWrapper centered><Calendar /></PageWrapper>} />
			<Route path="/contact" element={<PageWrapper centered><Contact /></PageWrapper>} />
		</Routes>
	</AnimatePresence>
	);
};

export default function App() {
	const [isOpen, setOpen] = useState(false);

	const menuRef = useRef<HTMLDivElement>(null);
    
    useEffect(() => {
      function handleClickOutside(event: MouseEvent) {
        if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
          setOpen(false);
        }
      }
    
      if (isOpen) {
        document.addEventListener('mousedown', handleClickOutside);
      }
    
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }, [isOpen]);

	const navItems = [
		{ link: '/', text: 'Home', image: Lines },
		{ link: '/about', text: 'About', image: Lines },
		{ link: '/projects', text: 'Projects', image: Lines },
		{ link: '/calendar', text: 'Calendar', image: Lines },
		{ link: '/contact', text: 'Contact', image: Lines },
	];

	// You can then use the 'isOpen' state to control the visibility of your actual navigation menu
	return (
		<>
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
					intensity={.75}
					rotationSpeed={0.3}
					glowAmount={0.002}
					pillarWidth={3}
					pillarHeight={0.4}
					noiseIntensity={0.5}
					pillarRotation={25}
					interactive={false}
					mixBlendMode="screen"
					quality="auto"
				/>
				<PageLayout/>
			</div>
			<div className="pageDiv">
				<BrowserRouter>
					{/* For whatever reason, the Hamburger and FlowingMenu components don't 
						play nice together in terms of corner alignment, so they must both
						be thrown into their own divs with custom CSS	
					*/}
				    <div ref={menuRef}>
    					<div className="cursor-target burger">
    						<Hamburger size={48}
    							duration={1}
    							color="var(--secondary)"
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
          								textColor="var(--blue)"
          								bgColor="var(--secondary-glow)"
          								marqueeBgColor="var(--red)"
          								marqueeTextColor="var(--text)"
          								borderColor="var(--secondary-lo)"
          							/>
    							</div>
    						)}
    					</div>
					</div>
					<AnimatedRoutes />
				</BrowserRouter>
			</div>
		</>
	);
}
