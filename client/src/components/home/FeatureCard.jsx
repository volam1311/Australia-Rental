function FeatureCard(props)
{
    return (
    <div className="rounded-xl bg-white px-8 py-10 shadow-md ring-1 ring-black/5 text-center">
        <div className="mx-auto mb-4 text-3xl leading-none">{props.icon}</div>
        <h3 className="text-lg font-semibold mb-2">{props.title}</h3>
        <p className="text-sm text-gray-600 leading-relaxed">{props.description}</p>
    </div>
    );
}

export default FeatureCard;