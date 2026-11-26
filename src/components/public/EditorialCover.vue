<script setup>
import { ref } from 'vue'

const failedSource = ref(null)

defineProps({
  src: {
    type: String,
    default: ''
  },
  alt: {
    type: String,
    default: ''
  },
  category: {
    type: String,
    default: ''
  }
})
</script>

<template>
  <div class="editorial-cover">
    <img
      v-if="src && failedSource !== src"
      :src="src"
      @error="failedSource = src"
      :alt="alt"
      width="640"
      height="400"
      loading="lazy"
      decoding="async"
    />
    <div v-else class="editorial-cover__fallback" role="img" :aria-label="alt">
      <span class="editorial-cover__sun"></span>
      <span class="editorial-cover__window"></span>
      <span class="editorial-cover__line editorial-cover__line--one"></span>
      <span class="editorial-cover__line editorial-cover__line--two"></span>
      <small v-if="category">{{ category }}</small>
    </div>
  </div>
</template>

<style scoped>
.editorial-cover {
  position: relative;
  overflow: hidden;
  aspect-ratio: 8 / 5;
  background: #e8e1d3;
}

.editorial-cover img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.editorial-cover__fallback {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  color: var(--public-ink, #102a2f);
  background:
    linear-gradient(
      145deg,
      rgba(255, 253, 247, 0.9),
      rgba(223, 215, 198, 0.72)
    ),
    repeating-linear-gradient(
      90deg,
      transparent 0 31px,
      rgba(16, 42, 47, 0.05) 32px
    );
}

.editorial-cover__sun {
  position: absolute;
  top: 18%;
  right: 16%;
  width: 18%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--public-vermilion, #b64738);
  box-shadow: 0 0 0 1rem rgba(182, 71, 56, 0.08);
}

.editorial-cover__window {
  position: absolute;
  bottom: -12%;
  left: 9%;
  width: 48%;
  height: 78%;
  border: 2px solid rgba(16, 42, 47, 0.55);
  border-bottom: 0;
  border-radius: 48% 48% 0 0;
}

.editorial-cover__window::before,
.editorial-cover__window::after {
  position: absolute;
  content: '';
  background: rgba(16, 42, 47, 0.35);
}

.editorial-cover__window::before {
  top: 0;
  bottom: 0;
  left: 50%;
  width: 1px;
}

.editorial-cover__window::after {
  top: 48%;
  right: 0;
  left: 0;
  height: 1px;
}

.editorial-cover__line {
  position: absolute;
  right: 10%;
  height: 2px;
  transform-origin: right;
  background: var(--public-gold, #b88a3b);
}

.editorial-cover__line--one {
  bottom: 27%;
  width: 31%;
  transform: rotate(-7deg);
}

.editorial-cover__line--two {
  bottom: 18%;
  width: 22%;
  transform: rotate(5deg);
}

.editorial-cover small {
  position: absolute;
  right: 1rem;
  bottom: 0.9rem;
  max-width: 42%;
  overflow: hidden;
  font-size: 0.72rem;
  font-weight: 750;
  letter-spacing: 0.08em;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}
</style>
