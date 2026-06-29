const API_BASE_URL = 'https://db.ygoprodeck.com/api/v7';

/**
 * Fetch cards from ygoprodeck API based on query params.
 * @param {Object} queryParams - Key-value pairs of query parameters
 * @returns {Promise<Array>} Array of card objects
 */
const fetchCards = async (queryParams = {}) => {
  try {
    const url = new URL(`${API_BASE_URL}/cardinfo.php`);
    
    // Add query parameters to URL
    Object.keys(queryParams).forEach(key => {
      if (queryParams[key]) {
        url.searchParams.append(key, queryParams[key]);
      }
    });

    const response = await fetch(url.toString());
    
    if (!response.ok) {
      if (response.status === 400) {
        // usually happens if no cards match the filter
        return [];
      }
      throw new Error(`YGOPRODeck API error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.data || [];
  } catch (error) {
    console.error('Error in fetchCards service:', error.message);
    throw error;
  }
};

module.exports = {
  fetchCards
};
