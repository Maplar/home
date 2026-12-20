<template>
  <!-- 加载 -->
  <Loading />
  <!-- 壁纸 -->
  <Background @loadComplete="loadComplete" />
  <!-- 主界面 -->
  <Transition name="fade" mode="out-in">
    <main id="main" v-if="store.imgLoadStatus">
      <div
        class="container"
        :class="{ 'home-layout': !store.boxOpenState && !store.setOpenState }"
        v-show="!store.backgroundShow"
      >
        <section
          ref="contentRef"
          class="all"
          :class="{ 'box-open': store.boxOpenState, 'features-open': store.mobileOpenState }"
          v-show="!store.setOpenState"
        >
          <MainLeft />
          <MainRight v-show="!store.boxOpenState" />
          <Box v-show="store.boxOpenState" />
        </section>
        <section class="more" v-show="store.setOpenState" @click="store.setOpenState = false">
          <MoreSet />
        </section>
      </div>
      <!-- 移动端页面切换：带文字的独立按钮，不再使用无说明的汉堡/X 图标 -->
      <nav
        class="mobile-tabs"
        aria-label="页面切换"
        v-show="!store.backgroundShow"
      >
        <span
          class="mobile-tabs__thumb"
          :class="{ 'is-features': store.mobileOpenState }"
          aria-hidden="true"
        ></span>
        <button
          type="button"
          class="mobile-tab"
          :class="{ 'is-active': !store.mobileOpenState }"
          :aria-current="!store.mobileOpenState ? 'page' : undefined"
          aria-controls="mobile-home-panel"
          @click="setMobileView(false)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 3.1 2.8 10.5l1.4 1.6L6 10.8V20h4.7v-5.6h2.6V20H18v-9.2l1.8 1.3 1.4-1.6L12 3.1Z"
            />
          </svg>
          <span>首页</span>
        </button>
        <button
          type="button"
          class="mobile-tab"
          :class="{ 'is-active': store.mobileOpenState }"
          :aria-current="store.mobileOpenState ? 'page' : undefined"
          aria-controls="mobile-features-panel"
          @click="setMobileView(true)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 4h6.5v6.5H4V4Zm9.5 0H20v6.5h-6.5V4ZM4 13.5h6.5V20H4v-6.5Zm9.5 0H20V20h-6.5v-6.5Z" />
          </svg>
          <span>功能</span>
        </button>
      </nav>
      <!-- 页脚 -->
      <Transition name="fade" mode="out-in">
        <Footer class="f-ter" v-show="!store.backgroundShow && !store.setOpenState" />
      </Transition>
      <!-- 台词打字机：始终位于页脚正上方 -->
      <Hitokoto v-show="!store.backgroundShow && !store.setOpenState" />
    </main>
  </Transition>
</template>

<script setup>
import { helloInit, checkDays } from "@/utils/getTime.js";
import { mainStore } from "@/store";
import Loading from "@/components/Loading.vue";
import MainLeft from "@/views/Main/Left.vue";
import MainRight from "@/views/Main/Right.vue";
import Background from "@/components/Background.vue";
import Footer from "@/components/Footer.vue";
import Hitokoto from "@/components/Hitokoto.vue";
import Box from "@/views/Box/index.vue";
import MoreSet from "@/views/MoreSet/index.vue";
import cursorInit from "@/utils/cursor.js";
import config from "@/../package.json";

const store = mainStore();
const contentRef = ref(null);

// 切换手机端界面，并把内容区滚回顶部，避免保留上一页的滚动位置
const setMobileView = (showFeatures) => {
  if (store.mobileOpenState === showFeatures) return;
  store.mobileOpenState = showFeatures;
  nextTick(() => {
    if (contentRef.value) contentRef.value.scrollTop = 0;
  });
};

// 页面宽度
const getWidth = () => {
  store.setInnerWidth(window.innerWidth);
};

// 加载完成事件
const loadComplete = () => {
  nextTick(() => {
    // 欢迎提示
    helloInit();
    // 默哀模式
    checkDays();
  });
};

// 监听宽度变化
watch(
  () => store.innerWidth,
  (value) => {
    if (value < 721) {
      store.boxOpenState = false;
      store.setOpenState = false;
    }
  },
);

onMounted(() => {
  // 自定义鼠标
  cursorInit();

  // 屏蔽右键
  document.oncontextmenu = () => {
    ElMessage({
      message: "为了浏览体验，本站禁用右键",
      grouping: true,
      duration: 2000,
    });
    return false;
  };

  // 鼠标中键事件
  window.addEventListener("mousedown", (event) => {
    if (event.button == 1) {
      store.backgroundShow = !store.backgroundShow;
      ElMessage({
        message: `已${store.backgroundShow ? "开启" : "退出"}壁纸展示状态`,
        grouping: true,
      });
    }
  });

  // 监听当前页面宽度
  getWidth();
  window.addEventListener("resize", getWidth);

  // 控制台输出
  const styleTitle1 = "font-size: 20px;font-weight: 600;color: rgb(244,167,89);";
  const styleTitle2 = "font-size:12px;color: rgb(244,167,89);";
  const styleContent = "color: rgb(30,152,255);";
  const title1 = "枫杨主页";
  const title2 = `
 _____ __  __  _______     ____     __
|_   _|  \\/  |/ ____\\ \\   / /\\ \\   / /
  | | | \\  / | (___  \\ \\_/ /  \\ \\_/ /
  | | | |\\/| |\\___ \\  \\   /    \\   /
 _| |_| |  | |____) |  | |      | |
|_____|_|  |_|_____/   |_|      |_|`;
  const content = `\n\n版本: ${config.version}\n主页: ${config.home}\nGithub: ${config.github}`;
  console.info(`%c${title1} %c${title2} %c${content}`, styleTitle1, styleTitle2, styleContent);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", getWidth);
});
</script>

<style lang="scss" scoped>
#main {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  transform: scale(1.2);
  transition: transform 0.3s;
  animation: fade-blur-main-in 0.65s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards;
  animation-delay: 0.5s;
  .mobile-tabs {
    display: none;
  }
  .container {
    width: 100%;
    height: 100vh;
    margin: 0 auto;
    padding: 0 0.5vw;
    .all {
      width: 100%;
      height: 100%;
      padding: 0 0.75rem;
      display: flex;
      flex-direction: row;
      justify-content: center;
      align-items: center;
    }
    // 桌面端采用等宽双栏、三行对齐的布局：先让内容在底部文字条以上的空间里居中
    @media (min-width: 721px) {
      &.home-layout {
        max-width: 1440px;
        padding-left: clamp(1.5rem, 4vw, 3rem);
        padding-right: clamp(1.5rem, 4vw, 3rem);
      }
      .all:not(.box-open) {
        display: grid;
        grid-template-columns: minmax(0, 460px) minmax(0, 600px);
        grid-template-rows: 165px auto 96px;
        justify-content: space-between;
        column-gap: clamp(1.5rem, 4vw, 7.5rem);
        row-gap: clamp(2.25rem, 5.5vh, 3.75rem);
        width: 100%;
        height: calc(100% - var(--footer-height, 46px) - var(--quote-bar-height, 64px));
        // 给顶部通知留出空间，也让整组内容略低于视觉几何中心
        padding: clamp(5.25rem, 10vh, 6rem) 0 0;
        align-content: center;
        align-items: center;

        // 拆掉两栏及其内部包装层，让卡片和标题直接参与共享网格
        > .left,
        > .right,
        :deep(.message),
        :deep(.links) {
          display: contents;
        }

        // 左栏：品牌标识、简介卡片、社交图标共用一条中轴
        :deep(.message > .logo) {
          grid-column: 1;
          grid-row: 1;
          align-self: center;
          justify-content: center;
          width: 100%;
          max-width: 100%;
        }
        :deep(.message > .logo .name) {
          width: auto;
        }
        :deep(.description) {
          grid-column: 1;
          grid-row: 2;
          align-self: stretch;
          width: 100%;
          max-width: 100%;
          margin-top: 0;
          padding: 1.25rem 1.5rem;
        }
        :deep(.social) {
          grid-column: 1;
          grid-row: 3;
          align-self: center;
          justify-self: center;
          max-width: min(460px, 100%);
          margin-top: 0;
        }

        // 右栏：首行音乐与时钟，末行音乐歌词；简介与社交图标仍落在左栏中轴
        :deep(.function) {
          grid-column: 2;
          grid-row: 1;
        }
        // 桌面端保留独立的博客入口卡片，与左栏简介同一行
        :deep(.links > .link-all) {
          grid-column: 2;
          grid-row: 2;
          align-self: stretch;
          display: flex;
        }
        :deep(.links > .link-all .item) {
          height: auto !important;
          min-height: 128px;
          flex: 1;
        }
        :deep(.right > .music-lyrics) {
          grid-column: 2;
          grid-row: 3;
          align-self: center;
        }
      }

      // 中等宽度的桌面视口：双栏按比例收拢，仍保持通透的栏间留白
      @media (max-width: 1230px) {
        .all:not(.box-open) {
          grid-template-columns: minmax(0, 0.43fr) minmax(0, 0.57fr);
          column-gap: clamp(2rem, 5vw, 4rem);
        }
      }
    }
    .more {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: #00000080;
      backdrop-filter: blur(20px);
      z-index: 2;
      animation: fade 0.5s;
    }
    @media (max-width: 1200px) {
      padding: 0 2vw;
    }
  }
  // 矮屏桌面端仍保留按 721px 排版的滚动方案；手机端由下方独立适配
  @media (min-width: 721px) and (max-height: 720px) {
    overflow-y: auto;
    overflow-x: hidden;
    .container {
      height: 721px;
      .more {
        height: 721px;
        width: calc(100% + 6px);
      }
      @media (min-width: 391px) {
        // w 1201px ~ max
        padding-left: 0.7vw;
        padding-right: 0.25vw;
        @media (max-width: 1200px) { // w 1101px ~ 1280px
          padding-left: 2.3vw;
          padding-right: 1.75vw;
        }
        @media (max-width: 1100px) { // w 993px ~ 1100px
          padding-left: 2vw;
          padding-right: calc(2vw - 6px);
        }
        @media (max-width: 992px) { // w 901px ~ 992px
          padding-left: 2.3vw;
          padding-right: 1.7vw;
        }
        @media (max-width: 900px) { // w 391px ~ 900px
          padding-left: 2vw;
          padding-right: calc(2vw - 6px);
        }
      }
    }
    .f-ter {
      top: calc(721px - var(--footer-height, 46px));
      @media (min-width: 391px) {
        padding-left: 6px;
      }
    }
  }
    // 手机端：首页品牌头部 + 居中的单一内容舞台 + 底部文字标签切换
  @media (max-width: 720px) {
    // 主界面本身是独立层级；歌单展开时临时抬到页面切换栏之上，避免歌单尾部被遮挡
    &:has(.music-widget.drawer-open) {
      z-index: 20;
    }

    --mobile-brand-top: max(52px, calc(env(safe-area-inset-top, 0px) + 40px));
    --mobile-brand-height: 56px;
    --mobile-nav-height: 56px;
    --mobile-nav-gap: 10px;
    --mobile-stage-top: calc(var(--mobile-brand-top) + var(--mobile-brand-height) + 14px);
    --mobile-stage-bottom: calc(
      var(--footer-height, 60px) + var(--quote-bar-height, 60px) + var(--mobile-nav-height) +
        var(--mobile-nav-gap) + 12px
    );
    --mobile-home-brand-size: clamp(3.5rem, 16vw, 4.15rem);
    --mobile-home-social-gap: 20px;
    --mobile-home-dock-height: 54px;
    --mobile-feature-center-offset: 0px;
    overflow: hidden;

    .mobile-tabs {
      position: absolute;
      left: 50%;
      bottom: calc(
        var(--footer-height, 60px) + var(--quote-bar-height, 60px) + var(--mobile-nav-gap)
      );
      z-index: 6;
      width: min(236px, calc(100% - 40px));
      height: var(--mobile-nav-height);
      padding: 4px;
      display: flex;
      align-items: center;
      border: 1px solid rgb(255 255 255 / 16%);
      border-radius: 999px;
      background: rgb(14 20 27 / 58%);
      box-shadow:
        0 8px 24px rgb(0 0 0 / 22%),
        inset 0 1px 0 rgb(255 255 255 / 12%);
      -webkit-backdrop-filter: blur(18px) saturate(125%);
      backdrop-filter: blur(18px) saturate(125%);
      transform: translateX(-50%);
      animation: fade 0.5s;

      &__thumb {
        position: absolute;
        top: 4px;
        bottom: 4px;
        left: 4px;
        width: calc(50% - 4px);
        border-radius: 999px;
        background: rgb(255 255 255 / 22%);
        box-shadow:
          inset 0 1px 0 rgb(255 255 255 / 20%),
          0 2px 8px rgb(0 0 0 / 16%);
        pointer-events: none;
        transition: transform 0.28s cubic-bezier(0.22, 0.61, 0.36, 1);

        &.is-features {
          transform: translateX(100%);
        }
      }
    }

    .mobile-tab {
      position: relative;
      z-index: 1;
      flex: 1;
      height: 100%;
      min-width: 0;
      padding: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      border: 0;
      border-radius: 999px;
      background: transparent;
      color: rgb(255 255 255 / 72%);
      font: inherit;
      font-size: 0.84rem;
      font-weight: 500;
      letter-spacing: 0.06em;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
      transition: color 0.25s ease;

      svg {
        flex: none;
        width: 17px;
        height: 17px;
        display: block;
        fill: currentColor;
      }

      &.is-active {
        color: #fff;
        font-weight: 600;
      }

      &:focus-visible {
        outline: 2px solid rgb(255 255 255 / 85%);
        outline-offset: 2px;
      }
    }

    .container {
      position: relative;
      width: 100%;
      height: 100%;
      padding: 0;

      .all:not(.box-open) {
        position: absolute;
        top: var(--mobile-stage-top);
        bottom: var(--mobile-stage-bottom);
        left: 0;
        width: 100%;
        height: auto;
        padding: 0 20px;
        display: flex;
        flex-direction: column;
        align-items: stretch;
        justify-content: flex-start;
        overflow-x: hidden;
        overflow-y: auto;
        overscroll-behavior: contain;
        scrollbar-width: none;
        -webkit-overflow-scrolling: touch;

        &::-webkit-scrollbar {
          display: none;
        }

        // 功能页不显示品牌：舞台向上延伸到原品牌锚点，由时钟天气占据页首
        &.features-open {
          top: var(--mobile-brand-top);
        }
      }
    }

    // 歌单是播放器卡片的浮层，展开时允许其越过可滚动内容区的边界完整显示
    &:has(.music-widget.drawer-open) .container .all:not(.box-open) {
      overflow: visible;
    }

    // 内容不足时上下等量留白，超出时从顶部开始滚动（不会裁掉顶部）
    :deep(.all > .left),
    :deep(.all > .right) {
      flex: none;
      margin-block: auto;
    }

    // 功能页右栏占满舞台，让时钟天气固定在页首、音乐在主视觉区居中
    :deep(.all.features-open > .right) {
      height: 100%;
      margin-block: 0;
    }

    // 品牌只由共用头部展示；桌面端的旧 Logo 保留但手机端不重复出现
    :deep(.message > .logo),
    :deep(.right > .logo) {
      display: none;
    }

    // 手机端简介不再保留桌面悬停玻璃效果所需的额外间距
    :deep(.message .description) {
      margin-top: 0;
    }
  }

  // 矮屏手机（如 375×667）：压缩固定区域和卡片留白，尽量一屏呈现完整内容
  @media (max-width: 720px) and (max-height: 740px) {
    --mobile-brand-top: max(42px, calc(env(safe-area-inset-top, 0px) + 32px));
    --mobile-brand-height: 46px;
    --mobile-nav-height: 54px;
    --mobile-nav-gap: 8px;
    --mobile-home-brand-size: clamp(3.15rem, 15vw, 3.7rem);
    --mobile-home-social-gap: 18px;
    --mobile-stage-top: calc(var(--mobile-brand-top) + var(--mobile-brand-height) + 10px);
    --mobile-stage-bottom: calc(
      var(--footer-height, 60px) + var(--quote-bar-height, 60px) + var(--mobile-nav-height) +
        var(--mobile-nav-gap) + 10px
    );

    .mobile-tab {
      gap: 6px;
      font-size: 0.8rem;

      svg {
        width: 16px;
        height: 16px;
      }
    }
  }

  // 更矮的屏幕（如 360×640）：仍保留 44px 以上的触控目标，只压缩留白与卡片高度
  @media (max-width: 720px) and (max-height: 660px) {
    --mobile-brand-top: max(40px, calc(env(safe-area-inset-top, 0px) + 30px));
    --mobile-brand-height: 44px;
    --mobile-stage-top: calc(var(--mobile-brand-top) + var(--mobile-brand-height) + 8px);
  }

  // 超矮屏给放大的品牌和底部卡片留出间距，避免品牌、图标与卡片相互挤压
  @media (max-width: 720px) and (max-height: 660px) {
    --mobile-home-social-gap: 16px;
    --mobile-feature-center-offset: 4px;
  }
  // 超窄屏的社交胶囊改为图标在上，胶囊本身增高 2px
  @media (max-width: 720px) and (max-width: 359px) {
    --mobile-home-dock-height: 56px;
    --mobile-home-social-gap: 12px;
  }
  @media (max-width: 720px) and (max-height: 600px) {
    --mobile-feature-center-offset: 6px;
  }

  // 超矮屏需要滚动时给底部悬浮歌词留出位置，滚到底也能完整露出歌词卡片
  @media (max-width: 720px) and (max-height: 600px) {
    .container .all:not(.box-open).features-open {
      padding-bottom: 56px;
    }
  }
}
</style>
