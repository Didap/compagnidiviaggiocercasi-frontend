<script setup lang="ts">
import { ref } from 'vue'
import { Star } from 'lucide-vue-next'

const rating = defineModel<number>({ default: 0 })
const hover = ref(0)

const labels = ['', 'Pessima', 'Mediocre', 'Buona', 'Ottima', 'Indimenticabile!']
</script>

<template>
    <div class="flex items-center gap-1">
        <button v-for="star in 5" :key="star" type="button" :aria-label="`${star} stelle`"
            @mouseenter="hover = star" @mouseleave="hover = 0" @click="rating = star"
            class="p-1 transition-transform hover:scale-110 focus:outline-none">
            <Star class="w-7 h-7 transition-colors"
                :class="(hover || rating) >= star ? 'fill-amber-400 text-amber-400' : 'text-slate-300'" />
        </button>
        <span class="ml-2 text-sm font-medium text-slate-400">{{ labels[hover || rating] }}</span>
    </div>
</template>
