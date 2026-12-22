<script setup lang="ts">
import { computed, nextTick, ref, shallowRef } from 'vue';
import { drawRound, practicePool } from '../../course/mix.ts';
import type { LessonData } from '../../course/types.ts';
import { useProgress } from '../../stores/progress.ts';
import ItemsForm from './ItemsForm.vue';

const props = defineProps<{ lesson: LessonData }>();
const progress = useProgress();
const pool = practicePool(props.lesson.exercises);
const session = new Map<string, boolean>();
const draw = () => drawRound(pool, progress.scores, session);
const round = shallowRef(draw());
const number = ref(1);
const checked = ref(false);
const heading = ref<HTMLElement>();
const ex = computed(() => ({
  id: 'mix-' + number.value,
  items: round.value.map(({ item }, i) => ({ ...item, n: i + 1 })),
  pass: Math.ceil(round.value.length * 0.8),
}));

function record(results: boolean[]) {
  round.value.forEach(({ id }, i) => session.set(id, results[i]!));
  checked.value = true;
}

async function again() {
  round.value = draw();
  checked.value = false;
  number.value++;
  await nextTick();
  heading.value?.focus();
  heading.value?.scrollIntoView({ block: 'center' });
}
</script>

<template>
  <section class="practice-grid">
    <div class="aura-card practice-side aura-stack" style="--aura-gap: var(--space-2)">
      <h2 ref="heading" tabindex="-1" class="aura-text aura-text--h3">Смешанная тренировка · раунд {{ number }}</h2>
      <p class="aura-text aura-text--body">Сначала повтори ошибки, затем реши другие задания урока.</p>
      <p class="aura-text aura-text--caption muted">Тренировка по желанию. После выхода результаты раундов сбросятся.</p>
    </div>
    <div class="practice-main aura-stack">
      <ItemsForm :key="number" :ex="ex" :round="round" base="" @checked="record">
        <template #next>
          <button v-if="checked" type="button" class="aura-btn aura-btn--success" @click="again">Ещё 10 заданий →</button>
        </template>
      </ItemsForm>
    </div>
  </section>
</template>
