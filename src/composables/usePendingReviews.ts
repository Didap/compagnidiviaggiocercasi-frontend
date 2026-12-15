import { ref } from 'vue'
import { $api } from '@/lib/api'

// Numero di recensioni in attesa di approvazione, condiviso tra la sidebar
// della dashboard e la pagina di moderazione (che lo aggiorna dalla sua lista).
const pendingCount = ref(0)

export function usePendingReviews() {
    const refreshPendingReviews = async () => {
        try {
            const res: any = await $api('/api/reviews/moderation')
            pendingCount.value = res.meta?.pending ?? 0
        } catch (err) {
            console.error('Error counting pending reviews:', err)
        }
    }

    return { pendingCount, refreshPendingReviews }
}
