import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";

// Shared layout for every logged-in page: navbar on top,
// and the current page rendered where <Outlet /> is.
function Layout() {
  return (
    <>
      <Navbar />
      <main>
        <Outlet />
      </main>
    </>
  );
}

export default Layout;
