<template>
  <!-- 功能区域 -->
  <div class="function">
    <el-row :gutter="20">
      <el-col :span="12">
        <div class="left">
          <Music v-if="showMusicPlayer" />
        </div>
      </el-col>
      <el-col :span="12">
        <div class="right cards">
          <div class="time">
            <div class="date">
              <span>{{ currentTime.year }}&nbsp;年&nbsp;</span>
              <span>{{ currentTime.month }}&nbsp;月&nbsp;</span>
              <span>{{ currentTime.day }}&nbsp;日&nbsp;</span>
              <span class="sm-hidden">{{ currentTime.weekday }}</span>
            </div>
            <div class="text">
              <span> {{ currentTime.hour }}:{{ currentTime.minute }}:{{ currentTime.second }}</span>
            </div>
          </div>
          <Weather />
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { getCurrentTime } from "@/utils/getTime";
import { musicPlayerConfig } from "@/config/musicConfig";
import Music from "@/components/Music.vue";
import Weather from "@/components/Weather.vue";

// 当前时间
const currentTime = ref({});
const timeInterval = ref(null);

// 是否在侧边栏显示音乐播放器组件
const showMusicPlayer = musicPlayerConfig.showInSidebar !== false;

// 更新时间
const updateTimeData = () => {
  currentTime.value = getCurrentTime();
};

onMounted(() => {
  updateTimeData();
  timeInterval.value = setInterval(updateTimeData, 1000);
});

onBeforeUnmount(() => {
  clearInterval(timeInterval.value);
});
</script>

<style lang="scss" scoped>
.function {
  height: 165px;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  .el-row {
    height: 100%;
    width: 100%;
    margin: 0 !important;
    .el-col {
      &:nth-of-type(1) {
        padding-left: 0 !important;
      }
      &:nth-of-type(2) {
        padding-right: 0 !important;
      }
      @media (max-width: 910px) {
        &:nth-of-type(1) {
          display: none;
        }
        &:nth-of-type(2) {
          padding: 0 !important;
          flex: none;
          max-width: none;
          width: 100%;
        }
      }
    }
    .left,
    .right {
      width: 100%;
      height: 100%;
    }
    .right {
      padding: 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      animation: fade 0.5s;
      .time {
        font-size: 1.1rem;
        text-align: center;
        .date {
          text-overflow: ellipsis;
          overflow-x: hidden;
          white-space: nowrap;
        }
        .text {
          margin-top: 10px;
          font-size: 3.25rem;
          letter-spacing: 2px;
          font-family: "UnidreamLED";
        }
        @media (min-width: 1201px) and (max-width: 1280px) {
          font-size: 1rem;
        }
        @media (min-width: 911px) and (max-width: 992px) {
          font-size: 1rem;
          .text {
            font-size: 2.75rem;
          }
        }
      }
      .weather {
        text-align: center;
        width: 100%;
        text-overflow: ellipsis;
        overflow-x: hidden;
        white-space: nowrap;
      }
    }
  }
}

// 桌面端的时钟天气卡片使用与音乐、歌词一致的透明玻璃质感
@media (min-width: 721px) {
  .function .el-row .right.cards {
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
    }

    // 不靠底色遮挡壁纸，只给时间文字加柔和的暗色描影保持清晰
    .time {
      text-shadow:
        0 1px 2px rgb(0 0 0 / 62%),
        0 2px 10px rgb(0 0 0 / 38%);
    }

    .weather {
      text-shadow: 0 1px 3px rgb(0 0 0 / 68%);
    }
  }
}

// 手机端功能页：时钟天气接管原品牌位，成为页首锚点；音乐作为唯一的大卡片在主视觉区居中
@media (max-width: 720px) {
  .function {
    height: 100%;
    display: block;

    .el-row {
      position: relative;
      width: 100%;
      height: 100%;
      margin: 0 !important;
      display: block;

      .el-col {
        &:nth-of-type(1),
        &:nth-of-type(2) {
          display: block;
          flex: none;
          width: 100%;
          max-width: 100%;
          padding: 0 !important;
        }

        // 音乐：在扩大了页首空间的舞台上居中，成为页面唯一的强视觉中心
        &:nth-of-type(1) {
          position: absolute;
          top: 50%;
          left: 0;
          z-index: 1;
          transform: translateY(-50%);
        }

        // 时钟天气：固定在页首，替代原先的 Maplar.cn 品牌
        &:nth-of-type(2) {
          position: relative;
          z-index: 2;
        }
      }

      .left,
      .right {
        width: 100%;
        height: auto;
      }

      .right {
        min-height: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-start;
        gap: 0;
        // 页首直接浮在壁纸上，用光影层次而非另一张卡片体现实体感
        border: 0;
        border-radius: 0;
        background: transparent;
        box-shadow: none;
        transform: none;
        -webkit-backdrop-filter: none;
        backdrop-filter: none;

        &:hover {
          transform: none;
        }

        .time {
          min-width: 0;
          max-width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0;
          text-align: center;
          white-space: nowrap;
          text-shadow:
            0 1px 2px rgb(0 0 0 / 52%),
            0 2px 10px rgb(0 0 0 / 30%);

          .date {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 0.76rem;
            font-weight: 500;
            line-height: 1.45;
            letter-spacing: 0.075em;
            color: rgb(255 255 255 / 88%);

            .sm-hidden {
              display: inline;
            }
          }

          .text {
            margin-top: 2px;
            font-size: clamp(2.55rem, 12vw, 3rem);
            line-height: 1.02;
            letter-spacing: 0.055em;
            color: rgb(255 255 255 / 97%);
            white-space: nowrap;
            text-shadow:
              0 1px 2px rgb(0 0 0 / 54%),
              0 3px 14px rgb(0 0 0 / 34%);
          }
        }

        .weather {
          min-width: 0;
          max-width: 100%;
          width: auto;
          margin-top: 3px;
          overflow: visible;
          white-space: normal;
          overflow-wrap: anywhere;
          text-overflow: clip;
          text-align: center;
          font-size: 0.78rem;
          font-weight: 500;
          line-height: 1.45;
          letter-spacing: 0.04em;
          color: rgb(255 255 255 / 84%);
          text-shadow:
            0 1px 2px rgb(0 0 0 / 58%),
            0 2px 8px rgb(0 0 0 / 32%);
        }
      }
    }
  }
}

@media (max-width: 720px) and (max-height: 740px) {
  .function .el-row .right {
    .time {
      .date {
        font-size: 0.71rem;
        letter-spacing: 0.055em;
      }

      .text {
        margin-top: 1px;
        font-size: clamp(2.28rem, 10.8vw, 2.5rem);
      }
    }

    .weather {
      margin-top: 2px;
      font-size: 0.72rem;
      line-height: 1.4;
    }
  }
}

@media (max-width: 720px) and (max-height: 660px) {
  .function .el-row {
    .el-col:nth-of-type(1) {
      top: calc(50% + 4px);
    }

    .right {
      .time {
        .date {
          font-size: 0.69rem;
        }

        .text {
          font-size: clamp(2.22rem, 10.4vw, 2.42rem);
        }
      }

      .weather {
        font-size: 0.7rem;
        line-height: 1.38;
      }
    }
  }
}

// 超矮屏会为底部悬浮歌词预留 padding，把播放器向下补回被压缩的半个留白
@media (max-width: 720px) and (max-height: 600px) {
  .function .el-row .el-col:nth-of-type(1) {
    top: calc(50% + 34px);
  }
}
</style>
