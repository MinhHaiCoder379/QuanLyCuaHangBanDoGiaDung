import { Outlet } from "react-router-dom";
import HeaderMigrated from "./components/layout/HeaderMigrated";
import Footer from "./components/layout/Footer";
import "./styles/migrated-styles.css"; // Old CSS imported here

function App() {
  return (
    <>
      <HeaderMigrated />
      <Outlet />
      <Footer />
    </>
  );
}

export default App;
