<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Navbar from '@/components/Navbar.vue'
import Button from '@/components/ui/button/Button.vue'
import Card from '@/components/ui/card/Card.vue'
import CardContent from '@/components/ui/card/CardContent.vue'
import {
  Star,
  Users,
  Calendar,
  MapPin,
  ArrowLeft,
  ArrowRight,
  Shield,
  Clock,
  Heart,
  ChevronLeft,
  ChevronRight,
  X,
  Tag,
  ChevronDown,
  Printer,
  Zap,
} from 'lucide-vue-next'
import { getImageUrl } from '@/utils/image'
import { getDiscount } from '@/utils/price'
import TripPrintSheet from '@/components/Trips/TripPrintSheet.vue'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import TripReviewForm from '@/components/Trips/TripReviewForm.vue'

const route = useRoute()
const router = useRouter()
const trip = ref<any>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const lightboxOpen = ref(false)
const lightboxIndex = ref(0)
const selectedOfferIndex = ref(0)
const expandedDays = ref<Set<number>>(new Set())

const apiUrl = import.meta.env.VITE_API_URL

const fetchTrip = async () => {
  try {
    const slug = route.params.slug
    const response = await fetch(`${apiUrl}/api/trips?filters[slug][$eq]=${slug}&populate[image][fields]=url&populate[gallery][fields]=url&populate[reviews][fields][0]=authorName&populate[reviews][fields][1]=rating&populate[reviews][fields][2]=content&populate[reviews][fields][3]=travelPeriod&populate[reviews][fields][4]=createdAt&populate[reviews][fields][5]=verified&populate[reviews][sort][0]=createdAt:desc&populate[itinerary][populate]=*&populate[offers][filters][attivo][$eq]=true&populate[offers][populate][itinerary][populate]=*`)
    if (!response.ok) throw new Error(`Errore HTTP: ${response.status}`)
    const data = await response.json()
    if (data.data && data.data.length > 0) {
      const tripData = data.data[0]?.attributes || data.data[0]
      // Guard: don't show inactive trips on public pages
      if (tripData.attivo === false) {
        error.value = 'Viaggio non disponibile'
      } else {
        trip.value = tripData
        preselectOfferFromQuery()
      }
    } else {
      error.value = 'Viaggio non trovato'
    }
  } catch (err: any) {
    error.value = err.message
    console.error('Error fetching trip:', err)
  } finally {
    loading.value = false
  }
}

import { isOfferBookable, formatOfferDateRange as formatDateRange, getOfferDuration as getDuration } from '@/utils/date'
import { getAvailableSeats, isLastMinuteVisible } from '@/utils/offer'

// Offers
const offers = computed(() => {
  const raw = trip.value?.offers
  if (!raw) return []
  const list = Array.isArray(raw) ? raw : raw?.data?.map((o: any) => o.attributes || o) || []
  const mapped = list.map((o: any) => o.attributes || o)

  // Sort: Bookable first, then Available, then Cheapest
  const sorted = mapped.sort((a: any, b: any) => {
    const aSeats = getAvailableSeats(a)
    const bSeats = getAvailableSeats(b)

    const aBookable = isOfferBookable(a)
    const bBookable = isOfferBookable(b)

    // Priority 1: Time constraint (Bookable first)
    if (aBookable && !bBookable) return -1
    if (!aBookable && bBookable) return 1

    // Priority 2: Availability (Seats)
    const aAvailable = aSeats > 0
    const bAvailable = bSeats > 0

    if (aAvailable && !bAvailable) return -1
    if (!aAvailable && bAvailable) return 1

    // Priority 3: Price
    return (a.price ?? Infinity) - (b.price ?? Infinity)
  })

  // Sconto e badge last minute calcolati una volta per data, non a ogni render
  return sorted.map((o: any) => ({ ...o, discount: getDiscount(o), isLastMinute: isLastMinuteVisible(o) }))
})

const selectedOffer = computed(() => offers.value[selectedOfferIndex.value] || null)

// Link diretti a una data (es. dalla sezione Last minute): /viaggio/:slug?offerta=<documentId>
function preselectOfferFromQuery() {
  const wanted = route.query.offerta
  if (!wanted) return
  const index = offers.value.findIndex((o: any) => String(o.documentId ?? o.id) === String(wanted))
  if (index >= 0) selectedOfferIndex.value = index
}

// Since offers are sorted by availability then price, the first one is the "effective" starting price
const cheapestOffer = computed(() => offers.value[0] ?? null)

// Image
const imageUrl = computed(() => {
  if (!trip.value?.image) return getImageUrl(null)
  const img = trip.value.image
  const firstImage = Array.isArray(img) ? img[0] : img
  const url = firstImage?.url || firstImage?.attributes?.url || firstImage?.data?.attributes?.url || firstImage?.data?.url
  return getImageUrl(url)
})

const galleryUrls = computed(() => {
  const gallery = trip.value?.gallery
  if (!gallery) return []
  const images = Array.isArray(gallery) ? gallery : gallery?.data || []
  return images.map((img: any) => {
    const url = img?.url || img?.attributes?.url
    return getImageUrl(url)
  })
})

// Reviews
const averageRating = computed(() => {
  const reviews = trip.value?.reviews?.data || trip.value?.reviews
  if (!Array.isArray(reviews) || reviews.length === 0) return 0
  const sum = reviews.reduce((acc: number, r: any) => acc + (r.attributes?.rating ?? r.rating ?? 0), 0)
  return (sum / reviews.length).toFixed(1)
})

const formatTravelPeriod = (period: string) => {
  if (!period) return ''
  // Handle ISO string or simple date
  const date = new Date(period)
  if (!isNaN(date.getTime())) {
    // Check if it's a full ISO string (contains T) to just show Month Year
    return date.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })
  }
  return period
}

const reviewsList = computed(() => {
  const reviews = trip.value?.reviews?.data || trip.value?.reviews
  if (!Array.isArray(reviews)) return []
  return reviews.map((r: any) => ({
    rating: r.attributes?.rating ?? r.rating ?? 0,
    content: r.attributes?.content ?? r.content ?? '',
    user: r.attributes?.authorName ?? r.authorName ?? 'Viaggiatore',
    travelPeriod: formatTravelPeriod(r.attributes?.travelPeriod ?? r.travelPeriod ?? ''),
    createdAt: r.attributes?.createdAt ?? r.createdAt,
    verified: !!r.verified,
  }))
})

// Offer helpers
const formatShortDate = (d: string) => {
  return new Date(d).toLocaleDateString('it-IT', { day: '2-digit', month: 'short' })
}

// Itinerary: use Offer's if populated, else Trip's
const itinerary = computed(() => {
  const offerIt = selectedOffer.value?.itinerary
  if (Array.isArray(offerIt) && offerIt.length > 0) return offerIt
  const tripIt = trip.value?.itinerary
  if (Array.isArray(tripIt) && tripIt.length > 0) return tripIt
  return []
})

// Download/stampa: si sceglie dalla select cosa mettere nel PDF, poi si apre la stampa del browser ("Salva come PDF")
type PrintMode = 'program' | 'full'
const printMode = ref<PrintMode>('program')
const printChoice = ref<string | undefined>(undefined)

// Le foto della versione completa vengono montate solo ora: aspetta che siano caricate, altrimenti escono vuote
const waitForPrintImages = async () => {
  const images = [...document.querySelectorAll<HTMLImageElement>('.print-sheet img')]
  await Promise.all(images.map((img) => (img.complete ? Promise.resolve() : img.decode().catch(() => {}))))
}

const onPrintChoice = async (value: string) => {
  if (value !== 'program' && value !== 'full') return
  printMode.value = value
  await nextTick()
  await waitForPrintImages()
  window.print()
  // Torna al placeholder, così la stessa voce si può scegliere di nuovo
  printChoice.value = undefined
}

const toggleDay = (index: number) => {
  if (expandedDays.value.has(index)) {
    expandedDays.value.delete(index)
  } else {
    expandedDays.value.add(index)
  }
}

// Lightbox
const openLightbox = (index: number) => {
  lightboxIndex.value = index
  lightboxOpen.value = true
}
const closeLightbox = () => { lightboxOpen.value = false }
const nextImage = () => { lightboxIndex.value = (lightboxIndex.value + 1) % galleryUrls.value.length }
const prevImage = () => { lightboxIndex.value = (lightboxIndex.value - 1 + galleryUrls.value.length) % galleryUrls.value.length }

const handleBooking = (offerId: number | string) => {
  console.log('[Booking] Initiating booking for offer:', offerId)
  if (!offerId) {
    console.error('[Booking] Missing offerId!')
    return
  }
  router.push(`/prenota/${offerId}`)
}

onMounted(fetchTrip)
</script>

<template>
  <div class="min-h-screen bg-slate-50">
    <Navbar />

    <!-- Loading -->
    <div v-if="loading" class="flex items-center justify-center min-h-screen">
      <div class="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="flex flex-col items-center justify-center min-h-screen gap-4">
      <p class="text-xl text-red-500 font-semibold">{{ error }}</p>
      <RouterLink to="/">
        <Button variant="outline" class="rounded-full gap-2">
          <ArrowLeft class="w-4 h-4" /> Torna alla Home
        </Button>
      </RouterLink>
    </div>

    <!-- Content -->
    <template v-else-if="trip">
      <!-- Hero Section -->
      <section class="relative h-[60vh] md:h-[70vh] overflow-hidden">
        <img :src="imageUrl" :alt="trip.title" class="w-full h-full object-cover" />
        <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"></div>
        <div
          class="absolute inset-0 bg-gradient-to-b from-black/90 via-black/50 to-transparent pointer-events-none h-1/2">
        </div>

        <!-- Back Button -->
        <RouterLink to="/"
          class="absolute top-32 left-6 md:left-12 bg-white/90 backdrop-blur-md px-4 py-2 rounded-xl shadow-lg flex items-center gap-2 hover:bg-white transition-colors z-10">
          <ArrowLeft class="w-4 h-4 text-slate-700" />
          <span class="text-sm font-bold text-slate-700">Indietro</span>
        </RouterLink>

        <!-- Hero Content -->
        <div class="absolute bottom-0 left-0 right-0 p-6 md:p-12">
          <div class="container mx-auto">
            <div class="flex flex-wrap items-center gap-3 mb-4">
              <div class="bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-sm">
                <MapPin class="w-4 h-4 text-primary" />
                <span class="text-sm font-bold text-slate-800">{{ trip.destination }}</span>
              </div>
              <div class="bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-sm">
                <Star class="w-4 h-4 fill-amber-400 text-amber-400" />
                <span class="text-sm font-bold text-slate-800">{{ averageRating }}</span>
                <span class="text-xs text-slate-500">({{ reviewsList.length }})</span>
              </div>
              <div v-if="offers.length > 1"
                class="bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-sm">
                <Tag class="w-4 h-4 text-primary" />
                <span class="text-sm font-bold text-slate-800">{{ offers.length }} date disponibili</span>
              </div>
            </div>

            <h1 class="text-4xl md:text-6xl font-black text-white leading-tight mb-2 drop-shadow-lg">
              {{ trip.title }}
            </h1>
            <p v-if="trip.shortDescription" class="text-lg text-white/80 max-w-2xl leading-relaxed">
              {{ trip.shortDescription }}
            </p>
          </div>
        </div>
      </section>

      <!-- Quick Info Bar -->
      <section v-if="selectedOffer" class="bg-white border-b border-slate-100 shadow-sm sticky top-0 z-30">
        <div class="container mx-auto px-6 py-4">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div class="flex flex-wrap items-center gap-6">
              <div class="flex items-center gap-2">
                <Calendar class="w-5 h-5 text-primary" />
                <div class="flex flex-col">
                  <span class="text-[10px] text-slate-400 font-bold uppercase">Date</span>
                  <span class="text-sm font-bold text-slate-700">{{ formatDateRange(selectedOffer) }}</span>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <Clock class="w-5 h-5 text-primary" />
                <div class="flex flex-col">
                  <span class="text-[10px] text-slate-400 font-bold uppercase">Durata</span>
                  <span class="text-sm font-bold text-slate-700">{{ getDuration(selectedOffer) }}</span>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <Users class="w-5 h-5 text-primary" />
                <div class="flex flex-col">
                  <span class="text-[10px] text-slate-400 font-bold uppercase">Posti</span>
                  <span class="text-sm font-bold text-slate-700">{{ getAvailableSeats(selectedOffer) }} / {{
                    selectedOffer.maxParticipants }} {{ getAvailableSeats(selectedOffer) === 1 ? 'posto disponibile' :
                      'posti disponibili' }}</span>
                </div>
              </div>
            </div>
            <div class="flex items-center gap-4">
              <div class="flex flex-col text-right">
                <span class="text-xs text-slate-400 font-bold uppercase">{{ offers.length > 1 ? 'A partire da' :
                  'Prezzo' }}</span>
                <div class="flex items-baseline justify-end gap-2">
                  <span v-if="cheapestOffer?.discount" class="text-sm font-bold text-slate-400 line-through">{{
                    cheapestOffer.discount.original }}€</span>
                  <span class="text-2xl font-black text-primary">{{ cheapestOffer?.price }}€</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Main Content -->
      <section class="container mx-auto px-6 py-12">
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-10">

          <!-- Left Column -->
          <div class="lg:col-span-2 space-y-10">

            <!-- Description -->
            <div>
              <h2 class="text-2xl font-bold text-slate-900 mb-6">Il Viaggio</h2>
              <div v-if="trip.description"
                class="prose prose-slate max-w-none prose-headings:text-slate-900 prose-p:text-slate-600 prose-p:leading-relaxed"
                v-html="trip.description"></div>
              <p v-else class="text-slate-500 italic">Descrizione completa in arrivo...</p>
            </div>

            <!-- Gallery -->
            <div v-if="galleryUrls.length > 0">
              <h2 class="text-2xl font-bold text-slate-900 mb-6">Galleria</h2>
              <div class="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div v-for="(url, index) in galleryUrls" :key="index"
                  class="relative aspect-[4/3] rounded-2xl overflow-hidden cursor-pointer group"
                  @click="openLightbox(Number(index))">
                  <img :src="url" :alt="`Foto ${Number(index) + 1}`"
                    class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                  <div
                    class="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300 flex items-center justify-center">
                    <div
                      class="opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 backdrop-blur-sm rounded-full p-3">
                      <ArrowRight class="w-5 h-5 text-slate-800" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Itinerary -->
            <div v-if="itinerary.length > 0">
              <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
                <h2 class="text-2xl font-bold text-slate-900">Programma del Viaggio</h2>
                <Select v-model="printChoice" @update:model-value="onPrintChoice">
                  <SelectTrigger aria-label="Scarica o stampa il viaggio"
                    class="w-auto gap-2 rounded-full h-10 px-4 font-medium border-slate-200 bg-white">
                    <Printer class="w-4 h-4" />
                    <SelectValue placeholder="Scarica / stampa" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="program">Solo il programma</SelectItem>
                    <SelectItem value="full">Pagina completa (foto e dettagli)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div class="space-y-3">
                <div v-for="(day, index) in itinerary" :key="index"
                  class="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden transition-all duration-200 hover:shadow-md">
                  <button @click="toggleDay(Number(index))"
                    class="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-slate-50 transition-colors">
                    <div class="flex items-center gap-3">
                      <div class="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <span class="text-xs font-black text-primary">{{ Number(index) + 1 }}</span>
                      </div>
                      <span class="font-bold text-slate-800">{{ day.title }}</span>
                    </div>
                    <ChevronDown class="w-5 h-5 text-slate-400 transition-transform duration-300 flex-shrink-0"
                      :class="{ 'rotate-180': expandedDays.has(Number(index)) }" />
                  </button>
                  <div v-show="expandedDays.has(Number(index))" class="px-5 pb-5 pt-0">
                    <div
                      class="pl-11 prose prose-sm prose-slate max-w-none prose-p:text-slate-600 prose-p:leading-relaxed"
                      v-html="day.description"></div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Reviews -->
            <div>
              <h2 class="text-2xl font-bold text-slate-900 mb-6">
                Recensioni
                <span v-if="reviewsList.length > 0" class="text-lg font-normal text-slate-400 ml-2">({{ reviewsList.length }})</span>
              </h2>
              <p v-if="reviewsList.length === 0" class="text-slate-500 mb-6">
                Ancora nessuna recensione per questo viaggio: racconta tu per primo com'è andata!
              </p>
              <div class="space-y-6">
                <TripReviewForm :trip-id="trip.documentId" />
                <Card v-for="(review, index) in reviewsList" :key="index"
                  class="rounded-3xl border-none shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden bg-white">
                  <CardContent class="p-8">
                    <div class="flex items-start gap-5">
                      <!-- Avatar -->
                      <div class="flex-shrink-0">
                        <div
                          class="w-14 h-14 bg-gradient-to-br from-primary/10 to-primary/5 rounded-2xl flex items-center justify-center border border-primary/10 shadow-inner">
                          <span class="text-xl font-black text-primary">{{ review.user.charAt(0).toUpperCase() }}</span>
                        </div>
                      </div>

                      <!-- Header Content -->
                      <div class="flex-grow min-w-0">
                        <div class="flex flex-wrap items-center justify-between gap-y-2 mb-1">
                          <div class="flex items-center gap-2">
                            <h3 class="text-lg font-bold text-slate-900 truncate pr-2">
                              {{ review.user.split('@')[0] }}
                            </h3>
                            <div v-if="review.verified" title="Ha partecipato a questo viaggio"
                              class="flex items-center gap-1 bg-green-50 text-green-700 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border border-green-100">
                              <Shield class="w-3 h-3" />
                              <span>Verificato</span>
                            </div>
                          </div>

                          <!-- Rating -->
                          <div class="flex items-center gap-1 bg-amber-50 px-2 py-1 rounded-lg">
                            <Star v-for="s in 5" :key="s" class="w-3.5 h-3.5"
                              :class="s <= review.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'" />
                          </div>
                        </div>

                        <!-- Metadata -->
                        <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 mb-4">
                          <span v-if="review.createdAt">
                            {{ new Date(review.createdAt).toLocaleDateString('it-IT', {
                              day: 'numeric', month: 'long',
                              year: 'numeric'
                            }) }}
                          </span>
                          <span v-if="review.travelPeriod"
                            class="flex items-center gap-1.5 text-primary font-medium bg-primary/5 px-2.5 py-1 rounded-md">
                            <Calendar class="w-3.5 h-3.5" />
                            Ha viaggiato a {{ review.travelPeriod }}
                          </span>
                        </div>

                        <!-- Content -->
                        <p v-if="review.content"
                          class="text-slate-700 leading-relaxed text-base italic pl-4 border-l-4 border-slate-100">
                          "{{ review.content }}"
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>

          <!-- Right Column - Offers & Booking -->
          <div class="lg:col-span-1">
            <div class="sticky top-28 space-y-4">

              <!-- Offer Selector (if multiple offers) -->
              <div v-if="offers.length > 1">
                <h3 class="text-sm font-bold text-slate-400 uppercase mb-3">Date Disponibili</h3>
                <div class="space-y-2">
                  <button v-for="(offer, index) in offers" :key="index" @click="selectedOfferIndex = Number(index)"
                    :class="[
                      'w-full text-left p-4 rounded-2xl border-2 transition-all duration-200',
                      selectedOfferIndex === Number(index)
                        ? 'border-primary bg-primary/5 shadow-md'
                        : 'border-slate-100 bg-white hover:border-slate-200 hover:shadow-sm'
                    ]">
                    <div class="flex items-center justify-between">
                      <div>
                        <p class="text-sm font-bold text-slate-800">
                          {{ formatShortDate(offer.startDate) }} - {{ formatShortDate(offer.endDate) }}
                        </p>
                        <span v-if="offer.isLastMinute"
                          class="inline-flex items-center gap-1 mt-1 bg-amber-100 text-amber-700 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">
                          <Zap class="w-3 h-3" /> Last minute
                        </span>
                        <p class="text-xs text-slate-500 mt-0.5">
                          {{ getAvailableSeats(offer) }} {{ getAvailableSeats(offer) === 1 ? 'posto disponibile' :
                            'posti disponibili' }}
                        </p>
                      </div>
                      <div class="flex flex-col items-end leading-tight">
                        <span v-if="offer.discount" class="text-xs font-bold text-slate-400 line-through">{{
                          offer.discount.original }}€</span>
                        <span class="text-lg font-black text-primary">{{ offer.price }}€</span>
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              <!-- Booking Card -->
              <Card v-if="selectedOffer" class="rounded-3xl border-none shadow-xl overflow-hidden">
                <CardContent class="p-0">
                  <!-- Price Header -->
                  <div class="bg-gradient-to-r from-primary to-primary/80 p-6 text-white">
                    <div v-if="selectedOffer.discount || selectedOffer.isLastMinute" class="flex flex-wrap items-center gap-2 mb-2">
                      <span v-if="selectedOffer.isLastMinute"
                        class="inline-flex items-center gap-1 bg-amber-400 text-amber-950 text-xs font-black uppercase px-2.5 py-1 rounded-full">
                        <Zap class="w-3.5 h-3.5" /> Last minute
                      </span>
                      <span v-if="selectedOffer.discount"
                        class="bg-rose-500 text-white text-xs font-black px-2.5 py-1 rounded-full">
                        -{{ selectedOffer.discount.percent }}%
                      </span>
                    </div>
                    <div class="flex items-baseline gap-2 mb-1">
                      <span v-if="selectedOffer.discount" class="text-xl font-bold text-white/60 line-through">{{
                        selectedOffer.discount.original }}€</span>
                      <span class="text-4xl font-black">{{ selectedOffer.price }}€</span>
                      <span class="text-white/70 text-sm">/ persona</span>
                    </div>
                  </div>

                  <!-- Booking Details -->
                  <div class="p-6 space-y-5">
                    <div class="flex items-center gap-3 text-slate-600">
                      <Calendar class="w-5 h-5 text-primary flex-shrink-0" />
                      <span class="text-sm font-medium">{{ formatDateRange(selectedOffer) }}</span>
                    </div>
                    <div class="flex items-center gap-3 text-slate-600">
                      <Clock class="w-5 h-5 text-primary flex-shrink-0" />
                      <span class="text-sm font-medium">{{ getDuration(selectedOffer) }}</span>
                    </div>
                    <div class="flex items-center gap-3 text-slate-600">
                      <Users class="w-5 h-5 text-primary flex-shrink-0" />
                      <span class="text-sm font-medium">{{ getAvailableSeats(selectedOffer) }} {{
                        getAvailableSeats(selectedOffer) === 1 ? 'posto disponibile' : 'posti disponibili' }} su {{
                          selectedOffer.maxParticipants }}</span>
                    </div>

                    <!-- Progress Bar -->
                    <div>
                      <div class="flex justify-between text-xs font-bold text-slate-400 uppercase mb-2">
                        <span>Posti occupati</span>
                        <span>{{ selectedOffer.occupiedSeats || 0 }}/{{ selectedOffer.maxParticipants }}</span>
                      </div>
                      <div class="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                        <div class="h-full rounded-full transition-all duration-700"
                          :class="getAvailableSeats(selectedOffer) <= 3 ? 'bg-orange-500' : 'bg-primary'"
                          :style="{ width: `${((selectedOffer.occupiedSeats || 0) / (selectedOffer.maxParticipants || 1)) * 100}%` }">
                        </div>
                      </div>
                    </div>

                    <div class="border-t border-slate-100 pt-5">
                      <div class="flex items-center justify-between mb-4">
                        <span class="text-sm text-slate-500">Acconto per prenotare</span>
                        <span class="text-xl font-black text-primary">{{ selectedOffer.depositPrice }}€</span>
                      </div>

                      <Button @click="handleBooking(selectedOffer.documentId)"
                        class="w-full rounded-2xl h-14 text-base font-bold shadow-lg hover:shadow-primary/30 transition-all duration-300 flex items-center justify-center gap-2 group/btn"
                        :variant="getAvailableSeats(selectedOffer) === 0 || !isOfferBookable(selectedOffer) ? 'secondary' : 'default'"
                        :disabled="getAvailableSeats(selectedOffer) === 0 || !isOfferBookable(selectedOffer)" size="lg">
                        <span v-if="!isOfferBookable(selectedOffer)">Prenotazioni Chiuse</span>
                        <span v-else-if="getAvailableSeats(selectedOffer) === 0">Viaggio al completo</span>
                        <span v-else>Blocca il posto con {{ selectedOffer.depositPrice }}€</span>
                        <ArrowRight v-if="getAvailableSeats(selectedOffer) > 0 && isOfferBookable(selectedOffer)"
                          class="w-5 h-5 transition-transform duration-300 group-hover/btn:translate-x-1" />
                      </Button>
                    </div>

                    <!-- Trust Signals -->
                    <div class="grid grid-cols-1 gap-3 pt-2">
                      <div class="flex items-center gap-2 text-xs text-slate-500">
                        <Shield class="w-4 h-4 text-green-500 flex-shrink-0" />
                        <span>Prenotazione sicura e protetta</span>
                      </div>
                      <div class="flex items-center gap-2 text-xs text-slate-500">
                        <Heart class="w-4 h-4 text-red-400 flex-shrink-0" />
                        <span>Cancellazione gratuita entro 15gg</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <!-- No offers state -->
              <Card v-else class="rounded-3xl border-none shadow-xl overflow-hidden">
                <CardContent class="p-6 text-center">
                  <p class="text-slate-500 font-medium">Nessuna offerta disponibile al momento.</p>
                  <p class="text-sm text-slate-400 mt-2">Torna presto per nuove date!</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <!-- Versione stampabile del programma: fuori da #app, in stampa sostituisce tutta la pagina (vedi style.css) -->
      <Teleport to="body">
        <TripPrintSheet :trip="trip" :offer="selectedOffer" :itinerary="itinerary" :mode="printMode"
          :cover-url="imageUrl" :gallery-urls="galleryUrls" :offers="offers" />
      </Teleport>
    </template>

    <!-- Lightbox -->
    <Teleport to="body">
      <div v-if="lightboxOpen" class="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center"
        @click.self="closeLightbox">
        <button @click="closeLightbox" class="absolute top-6 right-6 text-white/70 hover:text-white transition-colors">
          <X class="w-8 h-8" />
        </button>
        <button @click="prevImage"
          class="absolute left-4 md:left-8 text-white/70 hover:text-white transition-colors bg-white/10 hover:bg-white/20 rounded-full p-3">
          <ChevronLeft class="w-6 h-6" />
        </button>
        <img :src="galleryUrls[lightboxIndex]" class="max-h-[85vh] max-w-[90vw] object-contain rounded-lg shadow-2xl" />
        <button @click="nextImage"
          class="absolute right-4 md:right-8 text-white/70 hover:text-white transition-colors bg-white/10 hover:bg-white/20 rounded-full p-3">
          <ChevronRight class="w-6 h-6" />
        </button>
        <div class="absolute bottom-6 text-white/60 text-sm font-medium">
          {{ lightboxIndex + 1 }} / {{ galleryUrls.length }}
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.backdrop-blur-md {
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}
</style>
