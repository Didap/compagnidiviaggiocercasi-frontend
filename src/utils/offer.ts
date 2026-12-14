import { isOfferBookable } from '@/utils/date'

/** Posti ancora liberi di un'offerta (mai negativi). */
export const getAvailableSeats = (offer: any): number =>
    Math.max(0, (Number(offer?.maxParticipants) || 0) - (Number(offer?.occupiedSeats) || 0))

/**
 * Un'offerta segnata "last minute" viene mostrata come tale sul sito solo se è attiva,
 * ancora prenotabile e con posti liberi. Unica fonte di verità per home, schede, pagina viaggio e admin.
 */
export const isLastMinuteVisible = (offer: any): boolean =>
    !!offer?.lastMinute && offer.attivo !== false && isOfferBookable(offer) && getAvailableSeats(offer) > 0
