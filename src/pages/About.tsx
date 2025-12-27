import aboutMePic from "../images/AboutMe/aboutMePic.png";
import stephenSiu from "../images/AboutMe/stephenSiu.png";
import artist from "../images/AboutMe/artist.png";
import programmer from "../images/AboutMe/programmer.png";
import webDesigner from "../images/AboutMe/webDesigner.png";
import bloodArrow from "../images/AboutMe/bloodArrow.png";


export default function About() {
	return (
		<div>
			<div>
				<img src={aboutMePic} />
			</div>
			
        	<div id="aboutpagecont">
				<div>
					<img src={stephenSiu} />
            	</div>
			</div>

			<div id="APWdes">
                <div id="artist">
					<img src={artist} />
                </div>
                <div id="programmer">
                        <img src={programmer} />
                </div>
                <div id="webDesigner">
                        <img src={webDesigner} />
                </div>
				<div id="arrow">
                	<img src={bloodArrow} />
				</div>
			</div>
			
   			<div id="words">
                <p>
                    <br/>
                    Yup. That's my name. Stephen Siu. Or Steve for short.
                </p>
                <p>
                    I'm a recent graduate from Drexel University stationed in Philadelphia. An atypical engineer, I love the programming a
                </p>
                <p>
                    I consider myself a Jack of all Trades. When I'm not making webpages or writing apps to control my house, you'll find
                </p>
                <p>
                    Here's a little more about me if you're interested in the nitty gritty details:<br/>
                </p>
                <p>
                    Name: Stephen Siu<br/>
                    Education: Drexel University - B.S. in Computer Science<br/>
                    Skills:<br/>
                    &nbsp;&nbsp;&nbsp;&nbsp;Programming Skills:<br/>
                    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;C, C++, Java, Android, Python<br/>
                    &nbsp;&nbsp;&nbsp;&nbsp;Web Development Skills:<br/>
                    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;HTML, CSS, PHP, Javascript, Dreamweaver<br/>
                    &nbsp;&nbsp;&nbsp;&nbsp;OS Skills:<br/>
                    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Experienced in both Windows and Linux based operating systems<br/>
                    &nbsp;&nbsp;&nbsp;&nbsp;Office Skills:<br/>
                    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Microsoft Word, Excel, Powerpoint<br/>
                    &nbsp;&nbsp;&nbsp;&nbsp;Editing Software Skills:<br/>
                    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;After Effects, Audition, Dreamweaver, Fireworks, Illustrator, Photosho
                    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Premiere Pro, Sony Vegas Pro, Autodesk Maya, Mudbox<br/>
                </p>
                <p>
                    Feel free to browse through my portfolio or look through my projects, both past and in progress. If you would like to
                </p>
                <p>
                    If you would like to contact me regarding work (need a webpage, artwork/miscellaneous commisions, or long term work),
                </p>
            </div>
		</div>
	)
}


