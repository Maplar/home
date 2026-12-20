<template>
  <div
    id="mobile-home-panel"
    ref="panelRef"
    :class="store.mobileOpenState ? 'left hidden' : 'left'"
  >
    <!-- 手机端首页品牌与联系胶囊在同一列中排版，共用功能页主视觉的居中锚点 -->
    <header
      class="mobile-brand"
      :class="{ 'is-home': !store.mobileOpenState }"
      aria-label="Maplar.cn"
      v-show="!store.backgroundShow && !store.setOpenState"
    >
      <span class="mobile-brand__name">Maplar.cn</span>
    </header>
    <Message />
    <SocialLinks />
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from "vue";
import { mainStore } from "@/store";
import Message from "@/components/Message.vue";
import SocialLinks from "@/components/SocialLinks.vue";
const store = mainStore();

// 简介文案可能随屏幕宽度换行：把实际高度交给布局，居中位置在空间不足时才能安全回退
const panelRef = ref(null);
let quoteObserver;
onMounted(() => {
  const panel = panelRef.value;
  const quote = panel?.querySelector(".message .description");
  if (!panel || !quote) return;
  const syncQuoteHeight = () => {
    panel.style.setProperty(
      "--mobile-home-quote-height",
      `${quote.offsetHeight}px`,
    );
  };
  syncQuoteHeight();
  quoteObserver = new ResizeObserver(syncQuoteHeight);
  quoteObserver.observe(quote);
});
onBeforeUnmount(() => quoteObserver?.disconnect());
</script>

<style lang="scss" scoped>
.left {
  // flex: 1 0 0%;
  width: 50%;
  margin-right: 10px;
  transform: translateY(20px);
  .mobile-brand {
    display: none;
  }
  &.hidden {
    display: none;
  }
  @media (max-width: 720px) {
    margin-right: 0;
    width: 100%;
    height: 100%;
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    transform: none;
    --mobile-home-hero-height: calc(
      var(--mobile-home-brand-size) * 1.15 + var(--mobile-home-social-gap) +
        var(--mobile-home-dock-height)
    );
    // 优先与功能页音乐卡片共用舞台中心；极矮屏为简介留出空间后自动上移，避免内容被切换栏裁切
    --mobile-home-hero-top-preferred: calc(
      50vh + (var(--mobile-brand-top) - var(--mobile-stage-bottom)) * 0.5 +
        var(--mobile-feature-center-offset, 0px) - var(--mobile-stage-top) -
        var(--mobile-home-hero-height) * 0.5
    );
    --mobile-home-hero-top-limit: calc(
      100vh - var(--mobile-stage-top) - var(--mobile-stage-bottom) -
        var(--mobile-home-quote-height, 98px) - 10px - var(--mobile-home-hero-height)
    );

    // 简介卡片始终贴近舞台底部，把上方空间留给居中的品牌与联系方式
    > .message {
      order: 3;
      width: 100%;
      flex: none;
      margin-top: auto;
      margin-bottom: 0;
    }

    // 品牌与联系胶囊作为一个整体，中心与功能页音乐卡片使用同一个舞台锚点
    > .mobile-brand {
      position: relative;
      top: auto;
      left: auto;
      z-index: 3;
      order: 1;
      flex: none;
      width: 100%;
      height: auto;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-top: max(
        0px,
        min(var(--mobile-home-hero-top-preferred), var(--mobile-home-hero-top-limit))
      );
      pointer-events: none;
      animation: fade 0.5s;
    }

    .mobile-brand__name {
      font-family: "MaplarXingkai", "Pacifico-Regular", cursive;
      font-size: var(--mobile-home-brand-size);
      font-weight: 400;
      line-height: 1.15;
      letter-spacing: 0.01em;
      white-space: nowrap;
      color: #fff;
      text-shadow: 0 2px 12px rgb(0 0 0 / 32%);
    }

    // 联系胶囊紧跟品牌；空间不足时下方简介仍保留至少 10px 间距并允许舞台滚动
    > .social {
      position: relative;
      top: auto;
      right: auto;
      left: auto;
      order: 2;
      flex: none;
      margin: var(--mobile-home-social-gap) auto 10px;
    }
  }
}
</style>
