import { ref } from 'vue'
import { useToast } from './useToast'
import { useAuth } from './useAuth'
import { $api } from '@/lib/api'

export function useReviews() {
    const { success, error } = useToast()
    const { token, user } = useAuth()
    const loading = ref(false)

    // Crea una recensione: anche senza account (dalla pagina del viaggio).
    // Il backend la salva come bozza finché l'admin non la approva.
    const createReview = async (review: {
        trip: string // documentId del viaggio
        rating: number
        content: string
        authorName?: string
        website?: string // honeypot anti-bot, deve restare vuoto
    }) => {
        loading.value = true
        try {
            await $api('/api/reviews', { method: 'POST', body: JSON.stringify({ data: review }) })
            success('Grazie! Sarà pubblicata sulla pagina del viaggio dopo l\'approvazione del nostro staff.', 'Recensione inviata!')
            return true
        } catch (err: any) {
            console.error('Error creating review:', err)
            error(err.message || 'Impossibile inviare la recensione.', 'Errore')
            return false
        } finally {
            loading.value = false
        }
    }

    // Fetch reviews for the current user
    const fetchUserReviews = async () => {
        if (!user.value) return []
        loading.value = true
        try {
            // Use custom endpoint to reliably get user's reviews (including drafts)
            const url = `${import.meta.env.VITE_API_URL}/api/reviews/mine`

            console.log('[Reviews] Fetching mine:', url)

            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${token.value}`
                }
            })

            if (!response.ok) throw new Error('Failed to fetch reviews')

            const data = await response.json()
            console.log('[Reviews] Fetched:', data.data?.length)
            return data.data || []
        } catch (err) {
            console.error('Error fetching user reviews:', err)
            return []
        } finally {
            loading.value = false
        }
    }

    return {
        createReview,
        fetchUserReviews,
        loading
    }
}
