import { useEffect, useState } from 'react';
import ElectricBorder from '../component/ElectricBorder';

type TWindowSize = [number, number];

export default function Calendar() {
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
				   	src="https://calendar.google.com/calendar/embed?height=600&wkst=1&ctz=America%2FNew_York&showPrint=0&showTitle=0&src=YW5nZWxmaXJlN3hAZ21haWwuY29t&src=YzBlZjE5YWQzMzIzMzFiZjA2MDY0ZmEzODhmOWZiNGRlYmY4ODhiMzgxOGY3ODZiNGM5NGEwYWM5MTEwODUzN0Bncm91cC5jYWxlbmRhci5nb29nbGUuY29t&src=ZW4udXNhI2hvbGlkYXlAZ3JvdXAudi5jYWxlbmRhci5nb29nbGUuY29t&color=%239e69af&color=%230b8043&color=%23a79b8e"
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
