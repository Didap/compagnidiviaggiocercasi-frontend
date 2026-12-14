/** Giorni prima della partenza in cui si chiudono le prenotazioni, se l'offerta non lo specifica. */
export const DEFAULT_DAYS_BEFORE_CLOSE = 30

export const isOfferBookable = (offer: any): boolean => {
    if (!offer || !offer.startDate) return false

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const startDate = new Date(offer.startDate)
    startDate.setHours(0, 0, 0, 0)

    const diffTime = startDate.getTime() - today.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    const daysBeforeClose = typeof offer.daysBeforeClose === 'number' ? offer.daysBeforeClose : DEFAULT_DAYS_BEFORE_CLOSE

    return diffDays >= daysBeforeClose
}

const DAY_MS = 1000 * 60 * 60 * 24

/** "20 dicembre 2026 — 24 dicembre 2026" */
export const formatOfferDateRange = (offer: any): string => {
    if (!offer?.startDate || !offer?.endDate) return ''
    const fmt = (d: string) => new Date(d).toLocaleDateString('it-IT', { day: '2-digit', month: 'long', year: 'numeric' })
    return `${fmt(offer.startDate)} — ${fmt(offer.endDate)}`
}

/** "20 dic - 24 dic 2026" */
export const formatOfferShortDateRange = (offer: any): string => {
    if (!offer?.startDate || !offer?.endDate) return ''
    const fmt = (d: string) => new Date(d).toLocaleDateString('it-IT', { day: '2-digit', month: 'short' })
    return `${fmt(offer.startDate)} - ${fmt(offer.endDate)} ${new Date(offer.endDate).getFullYear()}`
}

/** "5 giorni / 4 notti" */
export const getOfferDuration = (offer: any): string => {
    if (!offer?.startDate || !offer?.endDate) return ''
    const nights = Math.ceil((new Date(offer.endDate).getTime() - new Date(offer.startDate).getTime()) / DAY_MS)
    const days = nights + 1
    return `${days} ${days === 1 ? 'giorno' : 'giorni'} / ${nights} ${nights === 1 ? 'notte' : 'notti'}`
}
