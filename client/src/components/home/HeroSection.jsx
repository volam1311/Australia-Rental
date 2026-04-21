import { useNavigate } from "react-router-dom";
function HeroSection()
{
    const navigate = useNavigate()
    return (
    <div className="flex flex-col items-center pb-10 bg-blue-800">
        <h1 className="text-4xl font-bold text-white p-3">Find your perfect home here</h1>
        <p className="text-lg text-white p-3">Browse through our wide range of properties and find your dream home</p>
        <button className="bg-white text-blue-600 px-4 py-2 rounded-md " onClick={() => navigate("/search-rentals")}>Search now</button>
    </div>
    );
}
export default HeroSection