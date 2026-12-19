<template>
  <span class="typewriter" role="text" :aria-label="accessibleText">
    <span aria-hidden="true">{{ displayedText }}</span>
  </span>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";

// 改造自 maplar-Firefly-blog 的 TypewriterText.astro：
// 保留逐字输入、逐字删除、多段循环与字素切分，改为 Vue 组件以适配本项目。
const props = defineProps({
  text: {
    type: [String, Array],
    default: "",
  },
  speed: {
    type: Number,
    default: 100,
  },
  deleteSpeed: {
    type: Number,
    default: 50,
  },
  pauseTime: {
    type: Number,
    default: 2000,
  },
});

const emit = defineEmits(["complete"]);

const segmenter =
  typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

const texts = computed(() => {
  const source = Array.isArray(props.text) ? props.text : [props.text];
  return source.map((item) => (item == null ? "" : String(item)));
});

const accessibleText = computed(() => texts.value.filter(Boolean).join(" "));
const displayedText = ref("");

let currentTextIndex = 0;
let currentIndex = 0;
let isDeleting = false;
let timeoutId = null;

const clearTimer = () => {
  if (timeoutId !== null) {
    clearTimeout(timeoutId);
    timeoutId = null;
  }
};

// Intl.Segmenter 按字素切分，避免中文、emoji 或组合字符被拆成半个字符。
const segmentText = (text) => {
  if (segmenter) {
    return Array.from(segmenter.segment(text), (item) => item.segment);
  }
  return Array.from(text);
};

const type = () => {
  const list = texts.value;
  if (!list.length) return;

  const segments = segmentText(list[currentTextIndex] || "");

  if (isDeleting) {
    if (currentIndex > 0) {
      currentIndex--;
      displayedText.value = segments.slice(0, currentIndex).join("");
      timeoutId = window.setTimeout(type, props.deleteSpeed);
    } else {
      // 当前文字删除完毕，短暂停留后开始输入下一段。
      isDeleting = false;
      currentTextIndex = (currentTextIndex + 1) % list.length;
      timeoutId = window.setTimeout(type, props.speed);
    }
    return;
  }

  if (currentIndex < segments.length) {
    currentIndex++;
    displayedText.value = segments.slice(0, currentIndex).join("");
    timeoutId = window.setTimeout(type, props.speed);
    return;
  }

  emit("complete");
  // 多段文字时，完整显示后暂停、删除，再循环下一段；单段文字保留显示结果。
  if (list.length > 1) {
    isDeleting = true;
    timeoutId = window.setTimeout(type, props.pauseTime);
  }
};

const reset = () => {
  clearTimer();
  displayedText.value = "";
  currentTextIndex = 0;
  currentIndex = 0;
  isDeleting = false;

  // 单段空字符串只显示光标，不启动输入循环。
  if (!texts.value.some(Boolean)) return;
  type();
};

watch(
  () => texts.value.join("\u0000"),
  () => reset(),
  { immediate: true },
);

onBeforeUnmount(clearTimer);
</script>

<style scoped>
.typewriter {
  display: inline;
  white-space: pre-wrap;
}

.typewriter::after {
  content: "|";
  margin-left: 2px;
  animation: typewriter-blink 1s infinite;
}

@keyframes typewriter-blink {
  0%,
  50% {
    opacity: 1;
  }
  51%,
  100% {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .typewriter::after {
    animation: none;
  }
}
</style>
