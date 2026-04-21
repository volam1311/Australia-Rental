import FeatureCard from "./FeatureCard";
function FeatureSection()
{
    return (
    <div className="mx-auto px-6 py-14">
        <h2 className="text-center text-3xl font-semibold mb-10">
            Why Choose Aussie Rentals?
        </h2>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                <FeatureCard icon="🏠" title="Wide Selection" description="Thousands of rental properties across all major Australian cities and regions" />
                <FeatureCard icon="✓" title="Verified Listings" description="All listings are verified to ensure they are legitimate and up to date" />
                <FeatureCard icon="🔍" title="Advanced Search" description="Filter by location, price, bedrooms, and more to find exactly what you need" />
        </div>
    </div>
    );
}

export default FeatureSection;