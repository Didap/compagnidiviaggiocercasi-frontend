<script setup lang="ts">
import { computed } from 'vue'
import logoRettangolare from '@/assets/logorettangolare.png'
import { getDiscount } from '@/utils/price'
import { formatOfferDateRange, getOfferDuration } from '@/utils/date'

// Versione stampabile del programma: invisibile a schermo, visibile solo in stampa.
// Va montata direttamente in <body> (Teleport): la classe "print-sheet" attiva la regola di stampa in style.css.
const props = defineProps<{
  trip: any
  offer: any | null
  itinerary: { title: string; description: string }[]
}>()

const discount = computed(() => getDiscount(props.offer))

const siteUrl = location.origin + location.pathname
</script>

<template>
  <article class="print-sheet hidden print:block text-slate-900 bg-white">
    <header class="flex items-center justify-between border-b-2 border-slate-200 pb-4 mb-6">
      <img :src="logoRettangolare" alt="Compagni di Viaggio Cercasi" class="h-12" />
      <span class="text-xs text-slate-500">{{ siteUrl }}</span>
    </header>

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

    <template v-if="itinerary.length > 0">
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
    </template>
  </article>
</template>

<style scoped>
@media print {
  .print-sheet {
    font-size: 11pt;
  }

  /* Testo del programma (HTML dall'editor): il plugin typography non è installato, quindi stili espliciti */
  .print-rich :deep(p) {
    margin: 0 0 0.4em;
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
}
</style>
