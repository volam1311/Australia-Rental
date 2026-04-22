import AboutValueCard from "./AboutValueCard";

const VALUES = [
  {
    title: "Transparency",
    icon: "◎",
    description:
      "We believe in clear communication and honest property listings. No hidden fees, no misleading information.",
  },
  {
    title: "Trust",
    icon: "✓",
    description:
      "All our listings are verified, and we maintain strict quality standards to ensure a safe experience for all users.",
  },
  {
    title: "Innovation",
    icon: "⚡",
    description:
      "We continuously improve our platform with the latest technology to make the rental process as seamless as possible.",
  },
];

function AboutValues() {
  return (
    <section>
      <h2 className="text-lg font-semibold text-gray-900">Our values</h2>
      <p className="mt-2 text-sm text-gray-600">
        Principles that guide how we build the experience for renters and
        landlords.
      </p>
      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
        {VALUES.map((v) => (
          <AboutValueCard
            key={v.title}
            title={v.title}
            description={v.description}
            icon={v.icon}
          />
        ))}
      </div>
    </section>
  );
}

export default AboutValues;