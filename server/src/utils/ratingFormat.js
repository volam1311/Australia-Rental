export function formatAverageRating(value) {
    if (value === null || value === undefined) {
      return null;
    }
    return Math.round(Number(value) * 100) / 100;
  }
  
  export function formatDateTime(value) {
    return new Date(value).toISOString();
  }
  
  export function formatRatingRow(row) {
    const result = {
      rating: row.rating,
      dateTime: formatDateTime(row.dateTime),
    };
    if (row.comment) {
      result.comment = row.comment;
    }
    return result;
  }
  
  export function formatUserRatingRow(row) {
    const result = {
      rentalId: row.rentalId,
      rating: row.rating,
      dateTime: formatDateTime(row.dateTime),
    };
    if (row.comment) {
      result.comment = row.comment;
    }
    return result;
  }
  
  export function formatReviewRow(row) {
    const result = {
      rating: row.rating,
      user: row.userEmail,
      dateTime: formatDateTime(row.dateTime),
    };
    if (row.comment) {
      result.comment = row.comment;
    }
    return result;
  }
  