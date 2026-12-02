export function validateProductFields({
  name,
  category,
  pricePerDay,
  description,
  imageUrl,
}) {
  const trimmedName = name.trim();
  if (!trimmedName) {
    return { error: 'Please enter a product name.' };
  }

  const parsedPrice = Number(pricePerDay);
  if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
    return { error: 'Please enter a valid daily price greater than ₹0.' };
  }

  const trimmedImageUrl = imageUrl.trim();
  if (trimmedImageUrl) {
    try {
      const parsedUrl = new URL(trimmedImageUrl);
      if (
        parsedUrl.protocol !== 'http:' &&
        parsedUrl.protocol !== 'https:'
      ) {
        return { error: 'Image URL must start with http:// or https://.' };
      }
    } catch {
      return { error: 'Please enter a valid Image URL or leave it blank.' };
    }
  }

  return {
    data: {
      name: trimmedName,
      category,
      price_per_day: parsedPrice,
      description: description.trim(),
      image_url: trimmedImageUrl || null,
    },
  };
}
