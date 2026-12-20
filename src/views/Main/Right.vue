<template>
  <div id="mobile-features-panel" :class="store.mobileOpenState ? 'right' : 'right hidden'">
    <!-- 功能区 -->
    <Func />
    <!-- 桌面端保留独立博客卡片；手机端隐藏，博客入口合并到首页联系方式中 -->
    <Links class="desktop-blog" />
    <!-- 音乐歌词 -->
    <Lyrics />
  </div>
</template>

<script setup>
import { mainStore } from "@/store";
import Func from "@/views/Func/index.vue";
import Links from "@/components/Links.vue";
import Lyrics from "@/components/Lyrics.vue";
const store = mainStore();
</script>

<style lang="scss" scoped>
.right {
  // flex: 1 0 0%;
  width: 50%;
  margin-left: 0.75rem;
  @media (max-width: 720px) {
    // 手机端：播放器是主体，时钟天气作为其下方的说明；歌词固定悬浮在页面底部
    display: flex;
    flex-direction: column;
    gap: 9px;
    margin-left: 0;
    width: 100%;
    &.hidden {
      display: none;
    }
    // 手机端不生成独立博客卡片，博客入口只出现在首页联系方式胶囊中
    > .desktop-blog {
      display: none;
    }
  }
  @media (max-width: 720px) and (max-height: 740px) {
    gap: 3px;
  }
  @media (max-width: 720px) and (max-height: 660px) {
    gap: 3px;
  }
}
</style>
