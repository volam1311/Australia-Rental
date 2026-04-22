import AboutHero from "../components/about/AboutHero";
import AboutMission from "../components/about/AboutMission";
import AboutOffers from "../components/about/AboutOffers";
import AboutValues from "../components/about/AboutValues";
import ContactDetails from "../components/about/ContactDetails";

function About() {
  return (
    <div className="bg-gray-50 pb-16 pt-6">
      <main className="mx-auto max-w-4xl px-6">
        <AboutHero />
        <div className="mt-10 space-y-10">
          <AboutMission />
          <AboutOffers />
          <AboutValues />
          <ContactDetails />
        </div>
      </main>
    </div>
  );
}

export default About;
