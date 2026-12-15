<script setup lang="ts">
import { ref, computed } from 'vue'
import { Loader2, CheckCircle2 } from 'lucide-vue-next'
import Card from '@/components/ui/card/Card.vue'
import CardContent from '@/components/ui/card/CardContent.vue'
import Button from '@/components/ui/button/Button.vue'
import Input from '@/components/ui/input/Input.vue'
import Label from '@/components/ui/label/Label.vue'
import Textarea from '@/components/ui/textarea/Textarea.vue'
import StarRatingInput from '@/components/StarRatingInput.vue'
import { useReviews } from '@/composables/useReviews'
import { useAuth } from '@/composables/useAuth'

const props = defineProps<{ tripId: string }>()

const { createReview, loading } = useReviews()
const { user } = useAuth()

// Da loggati il nome viene dal profilo (lo imposta il backend)
const hasProfileName = computed(() => !!user.value?.firstName?.trim())

const authorName = ref('')
const rating = ref(0)
const content = ref('')
const website = ref('') // honeypot: nascosto, i bot lo compilano
const sent = ref(false)

const canSubmit = computed(() =>
    rating.value > 0 && (hasProfileName.value || authorName.value.trim().length >= 2) && !loading.value
)

const submit = async () => {
    if (!canSubmit.value) return
    sent.value = await createReview({
        trip: props.tripId,
        rating: rating.value,
        content: content.value,
        authorName: authorName.value,
        website: website.value,
    })
}
</script>

<template>
    <Card class="rounded-3xl border-none shadow-sm bg-white">
        <CardContent class="p-8">
            <div v-if="sent" class="flex flex-col items-center text-center py-6 space-y-3">
                <CheckCircle2 class="w-12 h-12 text-green-600" />
                <h3 class="text-lg font-bold text-slate-900">Grazie per la tua recensione!</h3>
                <p class="text-slate-500 max-w-sm">
                    La pubblicheremo su questa pagina dopo una breve verifica del nostro staff.
                </p>
            </div>

            <form v-else class="space-y-5" @submit.prevent="submit">
                <h3 class="text-lg font-bold text-slate-900">Lascia una recensione</h3>

                <div>
                    <p class="text-sm font-bold text-slate-600 mb-2">Come valuti questo viaggio?</p>
                    <StarRatingInput v-model="rating" />
                </div>

                <div v-if="!hasProfileName" class="space-y-2">
                    <Label for="review-name" class="font-bold text-slate-700">Il tuo nome</Label>
                    <Input id="review-name" v-model="authorName" maxlength="60" autocomplete="given-name"
                        placeholder="Es. Giulia" />
                    <p class="text-xs text-slate-400">Sul sito comparirà solo il nome che scrivi qui.</p>
                </div>

                <div class="space-y-2">
                    <Label for="review-content" class="font-bold text-slate-700">La tua opinione</Label>
                    <Textarea id="review-content" v-model="content" rows="4" maxlength="2000" class="resize-none"
                        placeholder="Raccontaci com'è andata..." />
                </div>

                <!-- Honeypot anti-bot: invisibile agli utenti -->
                <input v-model="website" type="text" name="website" tabindex="-1" autocomplete="off"
                    aria-hidden="true" class="absolute -left-[9999px] w-px h-px opacity-0" />

                <div class="flex flex-wrap items-center justify-between gap-3">
                    <p class="text-xs text-slate-400">Le recensioni vengono pubblicate dopo l'approvazione dello staff.</p>
                    <Button type="submit" :disabled="!canSubmit" class="rounded-xl px-8 font-bold">
                        <Loader2 v-if="loading" class="w-5 h-5 animate-spin" />
                        <span v-else>Invia recensione</span>
                    </Button>
                </div>
            </form>
        </CardContent>
    </Card>
</template>
