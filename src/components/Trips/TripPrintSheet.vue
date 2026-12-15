<script setup lang="ts">
import { computed } from 'vue'
import logoRettangolare from '@/assets/logorettangolare.png'
import { getDiscount } from '@/utils/price'
import { formatOfferDateRange, getOfferDuration } from '@/utils/date'

// Versione stampabile del viaggio: invisibile a schermo, visibile solo in stampa.
// Va montata direttamente in <body> (Teleport): la classe "print-sheet" attiva la regola di stampa in style.css.
// mode "program": intestazione, dati della data scelta e programma giorno per giorno.
// mode "full": in più foto di copertina, descrizione, galleria e altre date disponibili.
const props = withDefaults(defineProps<{
  trip: any
  offer: any | null
  itinerary: { title: string; description: string }[]
  mode?: 'program' | 'full'
  coverUrl?: string
  galleryUrls?: string[]
  offers?: any[]
}>(), {
  mode: 'program',
  coverUrl: '',
  galleryUrls: () => [],
  offers: () => [],
})

const discount = computed(() => getDiscount(props.offer))
const isFull = computed(() => props.mode === 'full')
const otherOffers = computed(() => props.offers.filter((o) => o !== props.offer))

const siteUrl = location.origin + location.pathname
</script>

<template>
  <article class="print-sheet hidden print:block text-slate-900 bg-white">
    <header class="flex items-center justify-between border-b-2 border-slate-200 pb-4 mb-6">
      <img :src="logoRettangolare" alt="Compagni di Viaggio Cercasi" class="h-12" />
      <span class="text-xs text-slate-500">{{ siteUrl }}</span>
    </header>

    <img v-if="isFull && coverUrl" :src="coverUrl" :alt="trip.title"
      class="w-full h-64 object-cover rounded-xl mb-6" />

    <h1 class="text-3xl font-black leading-tight mb-1">{{ trip.title }}</h1>
    <p class="text-base font-bold text-slate-600 mb-4">{{ trip.destination }}</p>

    <dl v-if="offer" class="grid grid-cols-3 gap-4 border border-slate-200 rounded-xl p-4 mb-6 text-sm">
      <div>
        <dt class="text-[10px] font-bold uppercase text-slate-500">Date</dt>
        <dd class="font-bold">{{ formatOfferDateRange(offer) }}</dd>
      </div>
      <div>
        <dt class="text-[10px] font-bold uppercase text-slate-500">Durata</dt>
        <dd class="font-bold">{{ getOfferDuration(offer) }}</dd>
      </div>
      <div>
        <dt class="text-[10px] font-bold uppercase text-slate-500">Prezzo a persona</dt>
        <dd class="font-bold">
          <span v-if="discount" class="line-through text-slate-500 font-normal mr-1">{{ discount.original }}€</span>
          {{ offer.price }}€
          <span v-if="offer.depositPrice" class="block text-xs font-normal text-slate-600">
            Acconto: {{ offer.depositPrice }}€
          </span>
        </dd>
      </div>
    </dl>

    <p v-if="trip.shortDescription" class="text-sm text-slate-700 mb-6">{{ trip.shortDescription }}</p>

    <section v-if="isFull && trip.description" class="mb-8">
      <h2 class="text-xl font-black mb-3">Il viaggio</h2>
      <div class="print-rich text-sm" v-html="trip.description"></div>
    </section>

    <section v-if="isFull && galleryUrls.length > 0" class="mb-8">
      <h2 class="text-xl font-black mb-3">Galleria</h2>
      <div class="grid grid-cols-2 gap-3">
        <img v-for="(url, index) in galleryUrls" :key="index" :src="url" :alt="`Foto ${Number(index) + 1}`"
          class="w-full aspect-[4/3] object-cover rounded-lg break-inside-avoid" />
      </div>
    </section>

    <section v-if="itinerary.length > 0" :class="{ 'break-before-page': isFull }">
      <h2 class="text-xl font-black mb-4">Programma del viaggio</h2>
      <ol class="space-y-4">
        <!-- break-inside-avoid: non spezzare un giorno a metà tra due pagine, quando possibile -->
        <li v-for="(day, index) in itinerary" :key="index" class="break-inside-avoid">
          <h3 class="font-bold text-base mb-1">
            <span class="text-slate-500 mr-1">Giorno {{ Number(index) + 1 }} —</span>{{ day.title }}
          </h3>
          <div class="print-rich" v-html="day.description"></div>
        </li>
      </ol>
    </section>

    <section v-if="isFull && otherOffers.length > 0" class="mt-8 break-inside-avoid">
      <h2 class="text-xl font-black mb-3">Altre date disponibili</h2>
      <ul class="text-sm space-y-1">
        <li v-for="(o, index) in otherOffers" :key="index">
          <span class="font-bold">{{ formatOfferDateRange(o) }}</span>
          <span class="text-slate-600"> · {{ getOfferDuration(o) }} · {{ o.price }}€ a persona</span>
        </li>
      </ul>
    </section>
  </article>
</template>

<style scoped>
@media print {
  .print-sheet {
    font-size: 11pt;
  }

  /* Testo dall'editor (descrizione e programma): il plugin typography non è installato, quindi stili espliciti */
  .print-rich :deep(p) {
    margin: 0 0 0.4em;
  }

  .print-rich :deep(h2),
  .print-rich :deep(h3),
  .print-rich :deep(h4) {
    font-weight: 700;
    margin: 0.8em 0 0.3em;
  }

  .print-rich :deep(ul) {
    list-style: disc;
    padding-left: 1.4em;
    margin: 0 0 0.4em;
  }

  .print-rich :deep(ol) {
    list-style: decimal;
    padding-left: 1.4em;
    margin: 0 0 0.4em;
  }

  .print-rich :deep(strong) {
    font-weight: 700;
  }

  .print-rich :deep(img) {
    max-width: 100%;
    height: auto;
  }
}
</style>
