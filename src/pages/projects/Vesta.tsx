import QRRedirectManager from "../../component/QRRedirectManager";
import Vestaboard, { openSkyDataSource } from "../../component/Vestaboard";

/*	Vestaboard examples
<Vestaboard locationLabel="NEW YORK NY" />

<Vestaboard
  mode="message"
  lines={[{ text: "HELLO WORLD" }, { text: "WELCOME" }]}
/>
   
<Vestaboard
  mode="custom"
  dataSource={() => weatherDataSource(40.7128, -74.0060, "NEW YORK NY")}
  refreshInterval={10000}
  locationLabel="NEW YORK NY"
/>

<Vestaboard
  mode="custom"
  dataSource={() => openSkyDataSource(40.7128, -74.0060, 150)}
  refreshInterval={120000}
  locationLabel="NEW YORK NY"
/>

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

export default function Vesta() {
  return (
    <>
      <Vestaboard
        mode="custom"
        dataSource={() => openSkyDataSource(40.7128, -74.0060, 150)}
        refreshInterval={180000}
        locationLabel="NEW YORK NY"
      />
      <QRRedirectManager />
    </>
  );
}
