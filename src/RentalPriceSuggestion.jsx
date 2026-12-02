import { useEffect, useState } from 'react';
import { supabase } from './supabase';

const MIN_COMPARABLE_LISTINGS = 3;
const MAX_COMPARABLE_LISTINGS = 100;
const QUERY_DEBOUNCE_MS = 500;
const IGNORED_TERMS = new Set([
  'and', 'are', 'for', 'from', 'good', 'have', 'item', 'like', 'need',
  'rent', 'rental', 'rentals', 'the', 'this', 'with', 'you', 'your',
]);

function getSearchTerms(value, category) {
  return new Set(
    `${value} ${category}`
      .toLowerCase()
      .match(/[a-z0-9]{3,}/g)
      ?.filter((term) => !IGNORED_TERMS.has(term)) || [],
  );
}

function getTextRelevance(listing, searchTerms) {
  const listingTerms = getSearchTerms(
    `${listing.name || ''} ${listing.description || ''}`,
    '',
  );
  let matches = 0;
  searchTerms.forEach((term) => {
    if (listingTerms.has(term)) matches += 1;
  });
  return matches;
}

function getMedian(values) {
  const middle = Math.floor(values.length / 2);
  return values.length % 2 === 0
    ? (values[middle - 1] + values[middle]) / 2
    : values[middle];
}

function formatRupees(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(value);
}

function RentalPriceSuggestion({ category, name, description, ownerId, onApply }) {
  const [queryState, setQueryState] = useState({ key: '', status: 'idle', result: null });
  const inputKey = JSON.stringify([category, name, description, ownerId]);
  const inputReady = Boolean(category && name.trim() && ownerId);
  const currentState = queryState.key === inputKey ? queryState : null;
  const status = inputReady ? currentState?.status || 'loading' : 'idle';
  const result = currentState?.result;

  useEffect(() => {
    if (!category || !name.trim() || !ownerId) return undefined;

    let isCancelled = false;

    const timeoutId = window.setTimeout(async () => {
      setQueryState({ key: inputKey, status: 'loading', result: null });
      try {
        const { data, error } = await supabase
          .from('products')
          .select('id, name, description, price_per_day')
          .eq('category', category)
          .eq('availability_status', 'available')
          .neq('owner_id', ownerId)
          .order('created_at', { ascending: false })
          .limit(MAX_COMPARABLE_LISTINGS);

        if (isCancelled) return;
        if (error) {
          setQueryState({ key: inputKey, status: 'error', result: null });
          return;
        }

        const listings = (data || []).filter((listing) => {
          const price = Number(listing.price_per_day);
          return Number.isFinite(price) && price > 0;
        });
        const searchTerms = getSearchTerms(`${name} ${description}`, category);
        const relevantListings = listings.filter((listing) =>
          getTextRelevance(listing, searchTerms) > 0
        );
        const useTextMatches = relevantListings.length >= MIN_COMPARABLE_LISTINGS;
        const comparables = useTextMatches ? relevantListings : listings;

        if (comparables.length < MIN_COMPARABLE_LISTINGS) {
          setQueryState({
            key: inputKey,
            status: 'insufficient',
            result: { comparableCount: comparables.length },
          });
          return;
        }

        const prices = comparables
          .map((listing) => Number(listing.price_per_day))
          .sort((first, second) => first - second);
        setQueryState({
          key: inputKey,
          status: 'ready',
          result: {
            suggestedPrice: getMedian(prices),
            comparableCount: comparables.length,
            minimumPrice: prices[0],
            maximumPrice: prices[prices.length - 1],
            usedTextMatches: useTextMatches,
          },
        });
      } catch {
        if (!isCancelled) setQueryState({ key: inputKey, status: 'error', result: null });
      }
    }, QUERY_DEBOUNCE_MS);

    return () => {
      isCancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [category, name, description, ownerId, inputKey]);

  return (
    <div className="price-suggestion" aria-live="polite">
      <h3>Smart Rental Price Suggestion</h3>
      {status === 'idle' && (
        <p>Enter a product name to compare available listings in this category.</p>
      )}
      {status === 'loading' && <p>Checking comparable available listings...</p>}
      {status === 'error' && (
        <p className="price-suggestion-error">Price suggestions are unavailable right now. You can still enter your own price.</p>
      )}
      {status === 'insufficient' && (
        <p>
          Only {result.comparableCount} comparable {result.comparableCount === 1 ? 'listing was' : 'listings were'} found. At least {MIN_COMPARABLE_LISTINGS} are needed to suggest a price.
        </p>
      )}
      {status === 'ready' && result && (
        <>
          <p className="price-suggestion-value">{formatRupees(result.suggestedPrice)} <span>/ day suggested</span></p>
          <p>{result.comparableCount} comparable available listings used</p>
          <p>Price range: {formatRupees(result.minimumPrice)}–{formatRupees(result.maximumPrice)} per day</p>
          <p className="price-suggestion-explanation">
            Estimated using the median of available {category} listings
            {result.usedTextMatches ? ' with matching name or description terms' : ''}.
            Your own listings are excluded.
          </p>
          <button
            type="button"
            className="price-suggestion-apply"
            onClick={() => onApply(String(result.suggestedPrice))}
          >
            Use suggested price
          </button>
        </>
      )}
    </div>
  );
}

export default RentalPriceSuggestion;
