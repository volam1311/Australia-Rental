import { Outlet } from "react-router-dom";
import NavBar from "./NavBar";

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      <NavBar />
      <div className="flex-1">
        <Outlet />
      </div>
    </div>
  );
}

