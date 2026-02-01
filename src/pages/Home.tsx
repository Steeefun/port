import { useEffect, useState } from 'react';
import ElectricBorder from '../component/ElectricBorder';

type TWindowSize = [number, number];

export default function Home() {
	//embedded gCals do not support dark mode, so lower brightness
	const darkStyle = {
		filter: 'brightness(66%)',
	};

	const initSize: TWindowSize = [
		window.innerWidth,
		window.innerHeight,
  	];
  	const [windowSize, setWindowSize] = useState<TWindowSize>(initSize);
	
  	useEffect(() => {
		const handleResize = (): void => {
	  		setWindowSize([
				window.innerWidth,
				window.innerHeight,
			]);
		};
		
		window.addEventListener('resize', handleResize);
		return () => {
	  		window.removeEventListener('resize', handleResize);
		};
  	}, []);

	return (
		<ElectricBorder
			color="#50c850"
		  	speed={1}
		  	chaos={0.15}
		  	style={{ borderRadius: 16 }}
		>
			<div className="cursor-target">
				<iframe
			   		style={darkStyle}
				   	src="https://findtheinvisiblecow.com"
					width={windowSize[0]/2}
					height={windowSize[1]/2}
					max-width="100%"
					max-height="100%"
					>
				</iframe>
			</div>
		</ElectricBorder>
	)
}
