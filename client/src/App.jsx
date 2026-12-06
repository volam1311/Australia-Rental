import Home from "./pages/Home";
import About from "./pages/About";
import Login from "./pages/Login";
import Register from "./pages/Register";
import SearchRentals from "./pages/SearchRentals";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import MainLayout from "./components/layout/MainLayout";
import AuthLayout from "./components/layout/AuthLayout";
import RentalDetail from "./pages/RentalDetail";
import RatedRentals from "./pages/RatedRentals";
import RequireAuth from "./components/auth/RequireAuth";
import { AuthProvider } from "./contexts/AuthContext.jsx";
import NotFound from "./pages/NotFound";
import RedirectRentalFromSearch from "./pages/RedirectRentalFromSearch";
import CompareRentals from "./pages/CompareRentals";
import Favourites from "./pages/Favourites";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/search-rentals" element={<SearchRentals />} />
            <Route
              path="/search-rentals/:id"
              element={<RedirectRentalFromSearch />}
            />
            <Route path="/rentals/:id" element={<RentalDetail />} />
            <Route path="/compare" element={<CompareRentals />} />
            <Route path="/about" element={<About />} />
            <Route element={<RequireAuth />}>
              <Route path="/rated-rentals" element={<RatedRentals />} />
              <Route path="/favourites" element={<Favourites />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route element={<AuthLayout />}>
            <Route path="/register" element={<Register />} />
            <Route path="/login" element={<Login />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
export default App;
