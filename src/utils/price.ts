/**
 * Sconto di un'offerta.
 * `price` è sempre il prezzo effettivamente pagato; `originalPrice` (facoltativo)
 * è il prezzo pieno mostrato barrato. Lo sconto esiste solo se originalPrice > price.
 */
export const getDiscount = (offer: any): { original: number; percent: number } | null => {
    if (!offer) return null
    const price = Number(offer.price)
    const original = Number(offer.originalPrice)
    if (!Number.isFinite(price) || !Number.isFinite(original) || original <= price || price <= 0) return null
    const percent = Math.round((1 - price / original) * 100)
    // Sconti sotto l'1% verrebbero mostrati come "-0%": meglio non mostrarli
    if (percent < 1) return null
    return { original, percent }
}
