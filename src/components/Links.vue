<template>
  <div v-if="siteLinks.length" class="links">
    <!-- 网站入口：只保留启用的卡片，不再为单个入口额外加标题 -->
    <div class="link-all">
      <div
        v-for="item in siteLinks"
        :key="item.link"
        class="item cards"
        @click="jumpLink(item)"
      >
        <Icon size="26">
          <component :is="siteIcon[item.icon]" />
        </Icon>
        <span class="name text-hidden">{{ item.name }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { Icon } from "@vicons/utils";
// 可前往 https://www.xicons.org 自行挑选并在此处引入
import { Blog } from "@vicons/fa";
import siteLinks from "@/assets/siteLinks.json";

// 网站链接图标
const siteIcon = {
  Blog,
};

// 链接跳转
const jumpLink = (data) => {
  window.open(data.link, "_blank");
};
</script>

<style lang="scss" scoped>
.links {
  .link-all {
    .item {
      height: 100px;
      width: 100%;
      display: flex;
      align-items: center;
      flex-direction: row;
      justify-content: center;
      padding: 0 10px;
      animation: fade 0.5s;

      &:hover {
        transform: scale(1.02);
        background: rgb(0 0 0 / 40%);
        transition: 0.3s;
      }

      &:active {
        transform: scale(1);
      }

      .name {
        font-size: 1.1rem;
        margin-left: 8px;
      }
      @media (max-width: 720px) {
        height: 80px;
      }
      @media (max-width: 460px) {
        flex-direction: column;
        .name {
          font-size: 1rem;
          margin-left: 0;
          margin-top: 8px;
        }
      }
    }
  }

  // 桌面端：清透的玻璃入口卡片，边缘高光让轮廓在深浅壁纸上都清晰
  @media (min-width: 721px) {
    .link-all .item {
      border-color: var(--glass-border);
      background-color: var(--glass-tint);
      background-image: var(--glass-sheen);
      box-shadow: var(--glass-shadow);
      -webkit-backdrop-filter: var(--glass-filter);
      backdrop-filter: var(--glass-filter);
      transition:
        transform 0.3s ease,
        background-color 0.3s ease,
        border-color 0.3s ease,
        box-shadow 0.3s ease;

      &:hover {
        border-color: var(--glass-border-hover);
        background-color: var(--glass-tint-hover);
        background-image: var(--glass-sheen-hover);
        box-shadow: var(--glass-shadow-hover);
        transition:
          transform 0.3s ease,
          background-color 0.3s ease,
          border-color 0.3s ease,
          box-shadow 0.3s ease;
      }

      // 仅给图标和文字加投影，不额外填充卡片背景
      > .xicon {
        filter: drop-shadow(0 1px 2px rgb(0 0 0 / 55%))
          drop-shadow(0 1px 5px rgb(0 0 0 / 24%));
      }

      .name {
        text-shadow:
          0 1px 2px rgb(0 0 0 / 62%),
          0 1px 6px rgb(0 0 0 / 32%);
      }
    }
  }
}
</style>
