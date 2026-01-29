import * as motion from "motion/react-client"

export default function Projects() {
	return (
 		<>
			<motion.h1>Projects Page</motion.h1>
 			<motion.button
				style={box}
 				animate={{ rotate: 360 }}
 				transition={{ duration: 1 }}
			/>
		</>
	)
}

const box = {
    width: 100,
    height: 100,
    backgroundColor: "#ff0088",
    borderRadius: 5,
}
