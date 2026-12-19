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
        <section class="all" :class="{ 'box-open': store.boxOpenState }" v-show="!store.setOpenState">
          <MainLeft />
          <MainRight v-show="!store.boxOpenState" />
          <Box v-show="store.boxOpenState" />
        </section>
        <section class="more" v-show="store.setOpenState" @click="store.setOpenState = false">
          <MoreSet />
        </section>
      </div>
      <!-- 移动端菜单按钮 -->
      <Icon
        class="menu"
        size="24"
        v-show="!store.backgroundShow"
        @click="store.mobileOpenState = !store.mobileOpenState"
      >
        <component :is="store.mobileOpenState ? CloseSmall : HamburgerButton" />
      </Icon>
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
import { HamburgerButton, CloseSmall } from "@icon-park/vue-next";
import { mainStore } from "@/store";
import { Icon } from "@vicons/utils";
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

        // 右栏：音乐/时钟、博客入口、音乐歌词；简介与博客、社交图标与歌词逐行对齐
        :deep(.function) {
          grid-column: 2;
          grid-row: 1;
        }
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
  .menu {
    position: absolute;
    display: flex;
    justify-content: center;
    align-items: center;
    // 跟随底部文字条的实际高度，始终悬浮在文字条上方 8px
    bottom: calc(var(--footer-height, 46px) + var(--quote-bar-height, 68px) + 8px);
    left: calc(50% - 28px);
    width: 56px;
    height: 34px;
    background: rgb(0 0 0 / 20%);
    backdrop-filter: blur(10px);
    border-radius: 6px;
    transition: transform 0.3s;
    animation: fade 0.5s;
    &:active {
      transform: scale(0.95);
    }
    .i-icon {
      transform: translateY(2px);
    }
    @media (min-width: 721px) {
      display: none;
    }
  }
  @media (max-height: 720px) {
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
    .menu {
      left: 170.5px; // 391 * 0.5 - 25px
      // 矮屏下内容仍按 721px 排版，菜单需跟随后者，不能只按可视高度贴底
      bottom: calc(var(--footer-height, 64px) + var(--quote-bar-height, 60px) + 100vh - 717px);
      @media (min-width: 391px) {
        left: calc(50% - 25px);
      }
    }
    .f-ter {
      top: calc(721px - var(--footer-height, 46px));
      @media (min-width: 391px) {
        padding-left: 6px;
      }
    }
  }
  @media (max-width: 390px) {
    overflow-x: auto;
    .container {
      width: 391px;
    }
    .menu {
      left: 167.5px; // 391px * 0.5 - 28px
    }
    .f-ter {
      width: 391px;
    }
    @media (min-height: 721px) {
      overflow-y: hidden;
    }
  }
}
</style>
