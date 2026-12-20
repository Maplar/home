<template>
  <footer id="footer" ref="footerRef" :class="store.footerBlur ? 'blur' : null">
    <!-- 页脚始终展示站点版权与备案信息，音乐歌词由右栏的 Lyrics 组件展示 -->
    <div class="power">
      <div class="credit">
        Copyright &copy; {{ fullYear }} <span class="site-name">{{ siteName }}</span
        >. Powered by imsyy's theme
      </div>
      <!-- 备案信息与公安备案图标取自 Firefly 博客 -->
      <span class="filing">
        <a
          v-if="siteIcp"
          class="filing-link"
          href="https://beian.miit.gov.cn/"
          target="_blank"
          rel="noopener noreferrer"
        >
          {{ siteIcp }}
        </a>
        <span class="filing-separator" aria-hidden="true">/</span>
        <a
          class="filing-link police-link"
          href="https://beian.mps.gov.cn/#/query/webSearch?code=44188202001041"
          target="_blank"
          rel="noreferrer noopener"
        >
          <img
            src="/beian.png"
            alt="公安备案图标"
            width="18"
            height="20"
            loading="lazy"
            decoding="async"
          />
          <span>粤公网安备44188202001041号</span>
        </a>
      </span>
    </div>
  </footer>
</template>

<script setup>
import { mainStore } from "@/store";

const store = mainStore();
const footerRef = ref(null);
const fullYear = new Date().getFullYear();
let footerResizeObserver = null;

// 加载配置数据
const siteIcp = ref(import.meta.env.VITE_SITE_ICP);
const siteName = "maplar";

// 让小屏换行后的页脚高度自动同步，底部文字条与菜单始终贴在页脚上方
const syncFooterHeight = () => {
  const footer = footerRef.value;
  const host = footer?.parentElement;
  if (!footer || !host) return;
  const height = footer.offsetHeight;
  if (height > 0) {
    host.style.setProperty("--footer-height", `${height}px`);
  }
};

onMounted(() => {
  syncFooterHeight();
  if (typeof ResizeObserver !== "undefined" && footerRef.value) {
    footerResizeObserver = new ResizeObserver(syncFooterHeight);
    footerResizeObserver.observe(footerRef.value);
  } else {
    window.addEventListener("resize", syncFooterHeight);
  }
});

onBeforeUnmount(() => {
  footerResizeObserver?.disconnect();
  window.removeEventListener("resize", syncFooterHeight);
  footerRef.value?.parentElement?.style.removeProperty("--footer-height");
});
</script>

<style lang="scss" scoped>
#footer {
  width: 100%;
  min-height: 46px;
  padding: 8px 16px;
  position: absolute;
  bottom: 0;
  left: 0;
  z-index: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-size: 14px;
  // 文字不换行；空间不足时只允许在条目之间折行
  word-break: keep-all;
  white-space: nowrap;
  .power {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    line-height: 1.55;
    white-space: normal;
    animation: fade 0.3s;
  }
  .credit {
    max-width: 100%;
    text-wrap: balance;
  }
  .site-name {
    white-space: nowrap;
  }
  .filing {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 2px 0.28em;
  }
  .filing-link {
    color: #fff;
    font-weight: 500;
    transition: opacity 0.15s;
    &:hover {
      color: #fff;
      opacity: 0.85;
      text-decoration: none;
    }
  }
  .police-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    vertical-align: bottom;
    img {
      display: block;
      flex: none;
      width: 18px;
      height: 20px;
      object-fit: contain;
    }
  }
  .filing-separator {
    color: rgb(255 255 255 / 50%);
  }
  &.blur {
    backdrop-filter: blur(10px);
    background: rgb(0 0 0 / 25%);
    font-size: 16px;
  }
  @media (max-width: 720px) {
    padding: 8px 12px;
    font-size: 0.9rem;
    // 手机端备案信息保持紧凑的单行，避免挤压上方内容
    .filing {
      font-size: 0.75rem;
    }
    &.blur {
      font-size: 0.9rem;
    }
  }
  @media (max-width: 370px) {
    // 窄屏上略收字号，版权行保持单行，避免页脚挤占内容舞台
    .credit {
      font-size: 0.85rem;
      letter-spacing: -0.005em;
    }
  }
  @media (min-width: 721px) and (max-height: 720px) {
    // 高度由文字内容决定；上方位置由主容器按 --footer-height 计算
    bottom: auto;
  }
}
</style>
