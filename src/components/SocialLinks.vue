<template>
  <!-- 社交链接 -->
  <div v-if="enabledSocialLinks.length" class="social">
    <div class="link">
      <a
        v-for="item in enabledSocialLinks"
        :key="item.name"
        :href="item.url"
        target="_blank"
        @mouseenter="socialTip = item.tip"
        @mouseleave="socialTip = '通过这里联系我吧'"
      >
        <img class="icon" :src="item.icon" height="24" />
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
const enabledSocialNames = new Set(["Github", "BiliBili", "Email"]);
const enabledSocialLinks = computed(() =>
  socialLinks.filter((item) => enabledSocialNames.has(item.name)),
);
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
}
</style>
