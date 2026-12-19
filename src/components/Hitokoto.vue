<template>
  <!-- 打字机台词条：文案与节奏复用 Firefly 博客，点击打开博客 -->
  <a
    ref="quoteBarRef"
    class="hitokoto"
    :href="blogUrl"
    :title="`打开博客：${blogUrl}`"
    target="_blank"
    rel="noopener noreferrer"
  >
    <TypewriterText
      class="quote"
      :text="typewriterTexts"
      :speed="100"
      :delete-speed="50"
      :pause-time="2000"
    />
  </a>
</template>

<script setup>
import typewriterTexts from "@/assets/typewriterTexts.json";
import siteLinks from "@/assets/siteLinks.json";
import TypewriterText from "@/components/TypewriterText.vue";

const quoteBarRef = ref(null);
let barResizeObserver = null;

// 与“博客”卡片共用同一个目标地址，避免两处链接不一致
const blogUrl = siteLinks.find((item) => item.icon === "Blog")?.link || "https://blog.maplar.cn/";

// 把文字条的实际高度同步给页面，移动端菜单据此始终停留在文字条上方
const syncBarHeight = () => {
  const bar = quoteBarRef.value;
  const host = bar?.parentElement;
  if (!bar || !host) return;
  const height = bar.offsetHeight;
  if (height > 0) {
    host.style.setProperty("--quote-bar-height", `${height}px`);
  }
};

onMounted(() => {
  syncBarHeight();
  if (typeof ResizeObserver !== "undefined" && quoteBarRef.value) {
    barResizeObserver = new ResizeObserver(syncBarHeight);
    barResizeObserver.observe(quoteBarRef.value);
  } else {
    window.addEventListener("resize", syncBarHeight);
  }
});

onBeforeUnmount(() => {
  barResizeObserver?.disconnect();
  window.removeEventListener("resize", syncBarHeight);
  quoteBarRef.value?.parentElement?.style.removeProperty("--quote-bar-height");
});
</script>

<style lang="scss" scoped>
.hitokoto {
  position: absolute;
  left: 0;
  bottom: var(--footer-height, 46px); // 紧贴页脚上方，高度由 Footer 实测同步
  z-index: 1;
  width: 100%;
  box-sizing: border-box;
  min-height: 64px;
  margin: 0;
  padding: 10px clamp(16px, 4vw, 48px);
  display: flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-top: 1px solid rgb(255 255 255 / 8%);
  border-radius: 0; // 全宽矩形，不再使用圆角卡片
  background: rgb(0 0 0 / 24%);
  backdrop-filter: blur(12px);
  color: #fff;
  text-decoration: none;
  font: inherit;
  font-size: clamp(1.05rem, 1.45vw, 1.375rem);
  font-weight: 500;
  line-height: 1.6;
  letter-spacing: 0.03em;
  text-align: center;
  cursor: pointer;
  animation: fade 0.5s;
  transition: background-color 0.3s;

  &:hover {
    background: rgb(0 0 0 / 30%);
  }

  &:focus-visible {
    outline: 1px solid rgb(255 255 255 / 65%);
    outline-offset: -3px;
  }

  .quote {
    max-width: 100%;
    overflow-wrap: anywhere;
    text-shadow: 0 2px 8px rgb(0 0 0 / 35%);
  }

  @media (max-width: 720px) {
    min-height: 60px;
    padding: 10px 16px;
    font-size: 1rem;
    letter-spacing: 0.02em;
  }

  // 视口较矮时页面内容区固定为 721px，底部文字条与页脚一起放在滚动内容末端
  @media (max-height: 720px) {
    top: calc(721px - var(--footer-height, 46px)); // 与页脚顶端对齐
    bottom: auto;
    transform: translateY(-100%);
  }

  // 与页面、页脚保持相同的 391px 内容宽度
  @media (max-width: 390px) {
    width: 391px;
  }
}
</style>
