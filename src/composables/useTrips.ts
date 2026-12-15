import { ref } from 'vue'
import { $api } from '@/lib/api'

export interface Trip {
    id: number
    documentId?: string
    title: string
    slug: string
    description: string
    destination: string
    image?: any
    offers?: any[]
    reviews?: any[]
    attributes?: any // Fallback for some v4 structures
}

const trips = ref<Trip[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
// Più componenti della stessa pagina (es. home: Last minute + I Nostri Viaggi) chiedono gli stessi
// viaggi insieme: una richiesta identica già in corso viene riusata invece di ripeterla.
let pending: { key: string; promise: Promise<Trip[]> } | null = null

export function useTrips() {

    const fetchTrips = (params: any = {}): Promise<Trip[]> => {
        const key = JSON.stringify(params)
        if (pending?.key === key) return pending.promise
        const promise = loadTrips(params).finally(() => {
            if (pending?.promise === promise) pending = null
        })
        pending = { key, promise }
        return promise
    }

    const loadTrips = async (params: any = {}) => {
        loading.value = true
        error.value = null
        try {
            const defaultParams = {
                'populate[image][fields]': 'url',
                // Solo il voto: serve a media e conteggio nelle card (le recensioni
                // popolate sono solo quelle pubblicate, cioè approvate dall'admin)
                'populate[reviews][fields][0]': 'rating',
                'populate[offers][populate]': '*',
                'populate[offers][filters][attivo][$eq]': 'true',
                'filters[attivo][$eq]': 'true',
                ...params
            }

            // Senza paginazione Strapi si ferma a 25 viaggi: itera le pagine
            const all: any[] = []
            let page = 1
            let pageCount = 1
            do {
                const data: any = await $api('/api/trips', {
                    params: {
                        ...defaultParams,
                        'pagination[page]': page,
                        'pagination[pageSize]': 100
                    }
                })
                all.push(...(data.data || []))
                pageCount = data.meta?.pagination?.pageCount || 1
                page++
            } while (page <= pageCount)

            trips.value = all
            return trips.value
        } catch (err: any) {
            console.error('Error fetching trips:', err)
            error.value = err.message
            return []
        } finally {
            loading.value = false
        }
    }

    const getTripBySlug = (slug: string) => {
        return trips.value.find((t: any) => {
            const tSlug = t.attributes?.slug || t.slug
            return tSlug === slug
        })
    }

    const sortTripsBySoonestDeparture = (tripsToSort: Trip[]) => {
        const getActiveOffers = (trip: any) => {
            const t = trip.attributes || trip
            const offersRaw = t.offers
            const offers = Array.isArray(offersRaw?.data) ? offersRaw.data : (Array.isArray(offersRaw) ? offersRaw : [])
            return offers
                .map((o: any) => o.attributes || o)
                .filter((o: any) => o.attivo !== false)
        }

        const hasFeaturedOffer = (trip: any) => {
            return getActiveOffers(trip).some((o: any) => o.inEvidenza === true)
        }

        const getEarliestDate = (trip: any) => {
            let earliest = Infinity
            getActiveOffers(trip).forEach((o: any) => {
                if (o.startDate) {
                    const time = new Date(o.startDate).getTime()
                    if (time < earliest) earliest = time
                }
            })
            return earliest
        }

        return [...tripsToSort].sort((a: any, b: any) => {
            const aFeatured = hasFeaturedOffer(a)
            const bFeatured = hasFeaturedOffer(b)
            if (aFeatured && !bFeatured) return -1
            if (!aFeatured && bFeatured) return 1
            return getEarliestDate(a) - getEarliestDate(b)
        })
    }

    return {
        trips,
        loading,
        error,
        fetchTrips,
        getTripBySlug,
        sortTripsBySoonestDeparture
    }
}
