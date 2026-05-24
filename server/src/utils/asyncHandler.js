// Wrap the async handler in a promise and catch any errors.
export default function asyncHandler(handler)
{
    return (req, res, next) => {
        Promise.resolve(handler(req, res, next)).catch(next);
    }
} 