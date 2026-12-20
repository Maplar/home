<template>
  <!-- 社交链接 -->
  <div v-if="enabledSocialLinks.length" class="social">
    <span class="social-title">关注与联系</span>
    <div class="link">
      <a
        v-for="item in enabledSocialLinks"
        :key="item.name"
        :href="item.url"
        :target="isExternal(item.url) ? '_blank' : undefined"
        :rel="isExternal(item.url) ? 'noopener noreferrer' : undefined"
        :title="item.tip"
        :aria-label="`${item.label || item.name}：${item.tip}`"
        :class="{ 'is-mobile-entry': item.name === 'Blog' }"
        @mouseenter="socialTip = item.tip"
        @mouseleave="socialTip = '通过这里联系我吧'"
      >
        <img class="icon" :src="item.icon" width="24" height="24" alt="" />
        <span class="label">{{ item.label || item.name }}</span>
        <span class="hint">{{ item.tip }}</span>
        <svg class="arrow" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 17 17 7M8 7h9v9" />
        </svg>
      </a>
    </div>
    <span class="tip">{{ socialTip }}</span>
  </div>
</template>

<script setup>
import socialLinks from "@/assets/socialLinks.json";

// 社交链接提示
const socialTip = ref("通过这里联系我吧");

// 仅渲染已启用的社交组件，未启用的入口不会生成链接
const enabledSocialNames = new Set(["Github", "BiliBili", "Email", "Blog"]);
const enabledSocialLinks = computed(() =>
  socialLinks.filter((item) => enabledSocialNames.has(item.name)),
);

// 仅外部网页在新窗口打开；邮件等协议交给系统处理
const isExternal = (url) => /^https?:\/\//i.test(url);
</script>

<style lang="scss" scoped>
.social {
  margin-top: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  max-width: 460px;
  width: 100%;
  height: 42px;
  background-color: transparent;
  border-radius: 12px;
  backdrop-filter: blur(0);
  animation: fade 0.5s;
  .social-title,
  .label,
  .hint,
  .arrow {
    display: none;
  }
  transition:
    background-color 0.3s,
    backdrop-filter 0.3s;
  @media (max-width: 840px) {
    max-width: 100%;
    justify-content: center;
    .link {
      justify-content: space-evenly !important;
      width: 90%;
    }
    .tip {
      display: none !important;
    }
  }

  .link {
    display: flex;
    align-items: center;
    justify-content: center;
    a {
      display: inherit;
      .icon {
        margin: 0 12px;
        transition: transform 0.3s;
        &:hover {
          transform: scale(1.1);
        }
        &:active {
          transform: scale(1);
        }
      }
    }
  }
  .tip {
    display: none;
    position: absolute;
    right: 16px;
    top: 50%;
    margin: 0;
    color: rgb(255 255 255 / 78%);
    font-size: 0.9rem;
    white-space: nowrap;
    transform: translateY(-50%);
    pointer-events: none;
    animation: fade 0.5s;
  }
  @media (min-width: 768px) {
    .tip {
      display: block;
      opacity: 0;
      transition: opacity 0.25s ease;
    }
    &:hover {
      background-color: #00000040;
      backdrop-filter: blur(5px);
      .tip {
        opacity: 1;
      }
    }
  }

  // 桌面端博客保留为右栏独立卡片，联系方式只显示 GitHub、哔哩哔哩和邮件
  @media (min-width: 721px) {
    .link a.is-mobile-entry {
      display: none;
    }
  }

  // 手机端把四个入口（含博客）收进一条带文字说明的玻璃胶囊，和品牌组成统一的上方身份区
  @media (max-width: 720px) {
    margin-top: 14px;
    max-width: 100%;
    height: auto;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    background-color: transparent;

    .social-title,
    .hint,
    .arrow,
    .tip {
      display: none !important;
    }

    .link {
      box-sizing: border-box;
      display: flex;
      align-items: center;
      justify-content: stretch !important;
      gap: 2px;
      width: min(340px, 100%) !important;
      padding: 4px;
      border: 1px solid rgb(255 255 255 / 16%);
      border-radius: 999px;
      background: rgb(14 20 27 / 48%);
      box-shadow:
        0 10px 30px rgb(0 0 0 / 20%),
        inset 0 1px 0 rgb(255 255 255 / 14%);
      -webkit-backdrop-filter: blur(18px) saturate(120%);
      backdrop-filter: blur(18px) saturate(120%);

      a {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 1 1 0;
        min-width: 0;
        width: auto;
        height: 44px;
        padding: 0 3px;
        gap: 4px;
        border: 1px solid transparent;
        border-radius: 999px;
        color: rgb(255 255 255 / 90%);
        text-decoration: none;
        background-color: transparent;
        box-shadow: none;
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
        -webkit-tap-highlight-color: transparent;
        transition:
          background-color 0.2s ease,
          color 0.2s ease,
          border-color 0.2s ease,
          transform 0.16s ease;

        .icon {
          display: block;
          flex: none;
          width: 19px;
          height: 19px;
          margin: 0;
          filter: drop-shadow(0 1px 2px rgb(0 0 0 / 38%));
          transition: transform 0.2s ease;
        }

        .label {
          display: inline-block;
          margin: 0;
          color: inherit;
          font-size: clamp(0.69rem, 3vw, 0.78rem);
          font-weight: 500;
          line-height: 1;
          letter-spacing: 0.015em;
          white-space: nowrap;
          text-shadow: 0 1px 4px rgb(0 0 0 / 40%);
        }

        &:hover {
          color: #fff;
          text-decoration: none;
          border-color: rgb(255 255 255 / 10%);
          background-color: rgb(255 255 255 / 12%);
          .icon {
            transform: none;
          }
        }

        &:active {
          transform: scale(0.97);
          background-color: rgb(255 255 255 / 17%);
        }

        &:focus-visible {
          outline: 2px solid rgb(255 255 255 / 86%);
          outline-offset: 1px;
        }
      }
    }
  }

  @media (max-width: 720px) and (max-height: 740px) {
    margin-top: 12px;
  }

  @media (max-width: 720px) and (max-height: 660px) {
    margin-top: 10px;
  }

  // 超窄屏把图标叠在文字上方，四个入口仍保持独立的触控区域
  @media (max-width: 720px) and (max-width: 359px) {
    .link {
      width: min(304px, 100%) !important;
      a {
        height: 46px;
        flex-direction: column;
        gap: 3px;
        padding: 0 2px;
        .icon {
          width: 19px;
          height: 19px;
        }
        .label {
          font-size: 0.7rem;
        }
      }
    }
  }
}
</style>
