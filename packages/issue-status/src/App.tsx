import { Components } from "./components/Components";
import { DataNotice } from "./components/DataNotice";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { HistoricalIncidents } from "./incidents/HistoricalIncidents";
import { Incidents } from "./incidents/Incidents";

const App = () => (
  <div className="flex flex-col justify-between gap-8 max-w-[600px] py-8 px-4 mx-auto">
    <Header />
    <Incidents />
    <div className="flex flex-col gap-2">
      <Components />
      <DataNotice />
    </div>
    <HistoricalIncidents />
    <Footer />
  </div>
);

export default App;
