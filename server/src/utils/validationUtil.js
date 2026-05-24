export const SORTABLE_FIELDS = [
    "id",
    "title",
    "rent",
    "propertyType",
    "latitude",
    "longitude",
    "postcode",
    "state",
    "suburb",
    "bathrooms",
    "bedrooms",
    "parkingSpaces",
    "averageRating",
    "numRatings",
  ];
  // Reject any query parameters that are not allowed like SQL injection
  export function rejectAnyQuery(query, res) {
    const keys = Object.keys(query);
    if (keys.length > 0) {
      res.status(400).json({
        error: true,
        message: `Invalid query parameters: ${keys.join(", ")}. Query parameters are not permitted.`,
      });
      return false;
    }
    return true;
  }
  
  export function parseNonNegativeInt(value, paramName, res) {
    if (value === undefined) {
      return undefined;
    }
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 0) {
      res.status(400).json({
        error: true,
        message: `Invalid ${paramName} parameter. Must be a non-negative integer.`,
      });
      return null;
    }
    return parsed;
  }
  
  export function parseNonNegativeNumber(value, paramName, res) {
    if (value === undefined) {
      return undefined;
    }
    const parsed = Number(value);
    if (Number.isNaN(parsed) || parsed < 0) {
      res.status(400).json({
        error: true,
        message: `Invalid ${paramName} parameter. Must be a non-negative number.`,
      });
      return null;
    }
    return parsed;
  }
  
  export function isValidDateString(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }
  
  export function isPastDate(value) {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    const today = new Date();
    const todayUtc = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
    );
    return date < todayUtc;
  }
  