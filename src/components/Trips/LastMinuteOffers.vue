<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { Zap, Calendar, MapPin, Users, ArrowRight } from 'lucide-vue-next'
import { useTrips } from '@/composables/useTrips'
import { getImageUrl } from '@/utils/image'
import { formatOfferShortDateRange } from '@/utils/date'
import { getDiscount } from '@/utils/price'
import { getAvailableSeats, isLastMinuteVisible } from '@/utils/offer'

// Sezione home con le singole date segnate "Last minute" dall'admin.
// Usa gli stessi viaggi (attivi, pubblicati, con le offerte attive) caricati per "I Nostri Viaggi":
// nessuna richiesta in più. Si nasconde da sola se non ci sono date last minute visibili.

const { trips, fetchTrips } = useTrips()

const lastMinuteOffers = computed(() =>
  trips.value
    .flatMap((trip: any) => (trip.offers ?? []).map((offer: any) => ({ trip, offer })))
    .filter(({ offer }) => isLastMinuteVisible(offer))
    .sort((a, b) => new Date(a.offer.startDate).getTime() - new Date(b.offer.startDate).getTime())
    .map(({ trip, offer }) => {
      const seats = getAvailableSeats(offer)
      return {
        key: offer.documentId ?? offer.id,
        trip,
        price: offer.price,
        discount: getDiscount(offer),
        image: getImageUrl(trip.image?.url),
        dateRange: formatOfferShortDateRange(offer),
        seats,
        seatsLabel: seats === 1 ? 'Ultimo posto disponibile' : `${seats} posti disponibili`,
        link: { path: `/viaggio/${trip.slug}`, query: { offerta: offer.documentId ?? offer.id } },
      }
    })
)

onMounted(() => fetchTrips())
</script>

<template>
  <section v-if="lastMinuteOffers.length > 0" id="last-minute" class="py-20 bg-amber-50/60">
    <div class="container mx-auto px-6">
      <div class="flex items-center gap-3 mb-2">
        <div class="w-10 h-10 rounded-2xl bg-amber-400 flex items-center justify-center shadow-sm">
          <Zap class="w-5 h-5 text-white fill-white" />
        </div>
        <h2 class="text-3xl font-bold text-primary">Last minute</h2>
      </div>
      <p class="text-slate-500 mb-10">Partenze vicine con gli ultimi posti disponibili.</p>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <RouterLink v-for="item in lastMinuteOffers" :key="item.key" :to="item.link"
          class="group block rounded-3xl overflow-hidden bg-white shadow-sm transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-amber-500/10">
          <div class="relative h-56 overflow-hidden">
            <img :src="item.image" :alt="item.trip.title"
              class="h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-110" />
            <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent"></div>

            <div class="absolute top-4 left-4 right-4 flex flex-wrap gap-2">
              <span
                class="inline-flex items-center gap-1 bg-amber-400 text-amber-950 text-xs font-black uppercase px-2.5 py-1 rounded-xl shadow-sm">
                <Zap class="w-3.5 h-3.5" /> Last minute
              </span>
              <span v-if="item.discount"
                class="bg-rose-500 text-white text-xs font-black px-2.5 py-1 rounded-xl shadow-sm">
                -{{ item.discount.percent }}%
              </span>
            </div>

            <div class="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
              <div class="min-w-0">
                <p class="flex items-center gap-1 text-xs font-bold text-white/90">
                  <MapPin class="w-3.5 h-3.5" /> {{ item.trip.destination }}
                </p>
                <h3 class="text-xl font-extrabold text-white leading-tight truncate">{{ item.trip.title }}</h3>
              </div>
              <div class="bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-xl shadow-lg text-right shrink-0">
                <span v-if="item.discount" class="block text-xs font-bold text-slate-400 line-through leading-none">
                  {{ item.discount.original }}€</span>
                <span class="text-base font-black text-primary">{{ item.price }}€</span>
              </div>
            </div>
          </div>

          <div class="p-5 flex items-center justify-between gap-4">
            <div class="space-y-1.5 min-w-0">
              <p class="flex items-center gap-2 text-sm font-bold text-slate-700">
                <Calendar class="w-4 h-4 text-primary shrink-0" /> {{ item.dateRange }}
              </p>
              <p class="flex items-center gap-2 text-sm font-medium"
                :class="item.seats <= 3 ? 'text-orange-600' : 'text-slate-500'">
                <Users class="w-4 h-4 shrink-0" />
                {{ item.seatsLabel }}
              </p>
            </div>
            <span
              class="w-11 h-11 rounded-full bg-primary text-white flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:translate-x-1">
              <ArrowRight class="w-5 h-5" />
            </span>
          </div>
        </RouterLink>
      </div>
    </div>
  </section>
</template>
