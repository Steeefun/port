import { useNavigate } from 'react-router-dom';
import ElectricBorder from '../component/ElectricBorder';
import ProfileCard from '../component/ProfileCard'

export default function Home() {
	const navigate = useNavigate();
  	const handleLogin = () => {
		navigate('/contact');
	};

	return (
		<ElectricBorder
			color="#ffaf00"
		  	speed={1}
		  	chaos={0.15}
		  	style={{ borderRadius: 16 }}
			>
			<div className="cursor-target">
			<ProfileCard
		  		name="Stephen Siu"
			  	title="Just a guy with too many hobbies"
			  	handle="steefunshoe"
			  	status="I exist"
			  	contactText="Contact Me"
				avatarUrl="../../steefun.jpg"
				miniAvatarUrl="../../avatar.png"
				grainUrl="../../grain.jpg"
				behindGlowEnabled={false}
			  	showUserInfo
			  	enableTilt={true}
			  	enableMobileTilt={false}
			  	onContactClick={handleLogin}
			  	behindGlowColor="hsla(122, 100%, 70%, 0.6)"
			  	innerGradient="linear-gradient(145deg,hsla(122, 40%, 45%, 0.55) 0%,hsla(86, 60%, 70%, 0.27) 100%)"
			/>
			</div>
		</ElectricBorder>
	)
}
