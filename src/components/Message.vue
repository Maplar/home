<template>
  <!-- 基本信息 -->
  <div class="message">
    <!-- 手写站点标识 -->
    <div class="logo">
      <div class="name"><span class="brand">Maplar.cn</span></div>
    </div>
    <!-- 简介 -->
    <div class="description cards" @click="changeBox">
      <div class="content">
        <Icon size="16">
          <QuoteLeft />
        </Icon>
        <Transition name="fade" mode="out-in">
          <div :key="descriptionText.hello + descriptionText.text" class="text">
            <p v-if="descriptionText.hello" class="hello">{{ descriptionText.hello }}</p>
            <p>{{ descriptionText.text }}</p>
          </div>
        </Transition>
        <Icon size="16">
          <QuoteRight />
        </Icon>
      </div>
    </div>
  </div>
</template>

<script setup>
import { Icon } from "@vicons/utils";
import { QuoteLeft, QuoteRight } from "@vicons/fa";
import { Error } from "@icon-park/vue-next";
import { mainStore } from "@/store";
const store = mainStore();

// 简介区域文字
const descriptionText = reactive({
  hello: import.meta.env.VITE_DESC_HELLO,
  text: import.meta.env.VITE_DESC_TEXT,
});

// 切换右侧功能区
const changeBox = () => {
  if (store.getInnerWidth >= 721) {
    store.boxOpenState = !store.boxOpenState;
  } else {
    ElMessage({
      message: "当前页面宽度不足以开启盒子",
      grouping: true,
      icon: h(Error, {
        theme: "filled",
        fill: "#efefef",
      }),
    });
  }
};

// 监听状态变化
watch(
  () => store.boxOpenState,
  (value) => {
    if (value) {
      descriptionText.hello = import.meta.env.VITE_DESC_HELLO_OTHER;
      descriptionText.text = import.meta.env.VITE_DESC_TEXT_OTHER;
    } else {
      descriptionText.hello = import.meta.env.VITE_DESC_HELLO;
      descriptionText.text = import.meta.env.VITE_DESC_TEXT;
    }
  },
);
</script>

<style lang="scss" scoped>
.message {
  .logo {
    display: flex;
    justify-content: center;
    align-items: center;
    animation: fade 0.5s;
    max-width: 460px;
    .name {
      width: 100%;
      display: flex;
      justify-content: center;
      align-items: center;
      .brand {
        font-family: "MaplarXingkai", "Pacifico-Regular", cursive;
        font-size: clamp(4rem, 8vw, 6.5rem);
        font-weight: 400;
        line-height: 1.15;
        white-space: nowrap;
        letter-spacing: 0.01em;
      }
    }

    @media (max-width: 720px) {
      max-width: 100%;
    }
  }

  .description {
    padding: 1rem;
    margin-top: 3.5rem;
    max-width: 460px;
    animation: fade 0.5s;

      .content {
        display: flex;
        justify-content: space-between;
        position: relative;
        z-index: 1;
        filter: drop-shadow(0 1px 2px rgb(0 0 0 / 78%))
          drop-shadow(0 2px 8px rgb(0 0 0 / 52%))
          drop-shadow(0 0 18px rgb(0 0 0 / 32%));

      .text {
        margin: 0.75rem 1rem;
        line-height: 2rem;
        margin-right: auto;
        transition: opacity 0.2s;

        .hello {
          font-family: "Pacifico-Regular";
        }
        p {
          text-wrap: balance;
        }
      }

      .xicon:nth-of-type(2) {
        align-self: flex-end;
      }
    }
    @media (max-width: 720px) {
      max-width: 100%;
      padding: 12px 6px;
      pointer-events: none;
      border-color: rgb(255 255 255 / 12%);
      background-color: rgb(10 17 24 / 44%);
      box-shadow: 0 10px 28px rgb(0 0 0 / 14%);
      -webkit-backdrop-filter: blur(16px) saturate(112%);
      backdrop-filter: blur(16px) saturate(112%);

      // 手机端简介收紧为更矮的横向卡片：减小上下留白、行距和引号占位，让一句话尽量落在两行内
      .content .text {
        margin: 8px 0 8px 4px;
        font-size: clamp(0.9rem, 4vw, 0.9375rem);
        line-height: 28px;
      }
    }

    // 桌面端静置时完全融入壁纸，鼠标移入才浮出一层薄玻璃
    @media (min-width: 721px) {
      &.cards {
        position: relative;
        z-index: 0;
        isolation: isolate;
        border-color: transparent;
        background: transparent;
        box-shadow: none;
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
        transition: transform 0.3s ease;

        &::before {
          content: "";
          position: absolute;
          inset: -1px;
          z-index: -1;
          border: 1px solid var(--glass-border-hover);
          border-radius: inherit;
          background-color: var(--glass-tint-hover);
          background-image: var(--glass-sheen-hover);
          box-shadow: var(--glass-shadow-hover);
          -webkit-backdrop-filter: var(--glass-filter);
          backdrop-filter: var(--glass-filter);
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.3s ease;
        }

        &:hover::before,
        &:focus-visible::before {
          opacity: 1;
        }
      }

      .text {
        font-weight: 500;
        letter-spacing: 0.012em;
      }
    }

    // 超窄屏收紧行距与内边距，让居中的首页身份区和底部简介仍能同时完整呈现
    @media (max-width: 359px) {
      padding: 8px 5px;

      .content .text {
        margin: 6px 0 6px 4px;
        line-height: 24px;
      }
    }
  }
}
</style>
