import audrey from "../../images/Audrey.png";
import cards from "../../images/Cards.png";
import gamer from "../../images/Gamer.png";
import glass from "../../images/Glass.png";
import mickey from "../../images/Mickey.png";
import wonderland from "../../images/Wonderland.png";

export default function Portfolio() {
	return (
		<>
			<h1>Portfolio Page</h1>
			<img src={audrey} alt="Audrey" /><br/>
			<img src={cards} alt="Cards" /><br/>
			<img src={gamer} alt="Gamer" /><br/>
			<img src={glass} alt="Glass" /><br/>
			<img src={mickey} alt="Mickey" /><br/>
			<img src={wonderland} alt="Wonderland" /><br/>
		</>
	)
}

