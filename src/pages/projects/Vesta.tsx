import { useState, useEffect } from 'react';
import ConfigManager from "../../component/ConfigManager";
import Vestaboard, { rotatingMessagesSource } from "../../component/Vestaboard";

export default function Vesta() {
  const [messageSource, setMessageSource] = useState<string[]>([]);

  useEffect(() => {
	  fetch('https://api.steefun.com/api/vesta-bank/')
  	  .then(res => res.json())
  	  .then(json => setMessageSource(json.data))
  	  .catch(err => console.error(err));
  }, []);

  return (
    <>
	  <Vestaboard
	    mode="custom"
		dataSource={rotatingMessagesSource(messageSource)}
		refreshInterval={30000}
		locationLabel="New York NY"
		timezone="America/New_York"
	  />
      <ConfigManager />
    </>
  );
}

/*	Vestaboard examples
   Basic clock:
    <Vestaboard locationLabel="NEW YORK NY" />

   Static message:
    <Vestaboard
      mode="message"
      lines={[{ text: "HELLO WORLD" }, { text: "WELCOME" }]}
    />

  Live weather feed:
    <Vestaboard
      mode="custom"
      dataSource={() => weatherDataSource(40.7128, -74.0060, "NEW YORK NY")}
      refreshInterval={60000}
      locationLabel="NEW YORK NY"
    />

  Live overhead flight traffic (via Flask proxy, no key required):
    <Vestaboard
      mode="custom"
      dataSource={() => openSkyDataSource(40.7128, -74.0060, 150, "/api/opensky")}
      refreshInterval={180000}
      locationLabel="NEW YORK NY"
    />

  Live data with a default message shown when switching to message mode:
    <Vestaboard
      mode="custom"
      dataSource={() => openSkyDataSource(40.7128, -74.0060, 150, "/api/opensky")}
      messageLines={[{ text: "FLIGHT TRACKER" }, { text: "CLICK LIVE DATA" }]}
      refreshInterval={180000}
      locationLabel="NEW YORK NY"
    />

  messageLines priority when entering message mode:
    1. Text currently in the input field (if any)
    2. messageLines prop (if provided)
    3. lines prop (if provided)

  Toggle sound programmatically (e.g. from a parent component):
    import { toggleFlapSound } from "./Vestaboard";
  mute
  unmute
  toggle

  Color tiles via cells API (each cell is either a character OR a solid color tile):
    <Vestaboard
      mode="message"
      lines={[
        { text: "HELLO WORLD" },
        { cells: [
          { char: " " }, { char: " " }, { char: " " },
          { char: " ", color: "red" },
          { char: " ", color: "orange" },
          { char: " ", color: "yellow" },
          { char: " ", color: "green" },
          { char: " ", color: "blue" },
          { char: " ", color: "violet" },
          { char: " ", color: "white" },
        ]},
      ]}
    />
*/
