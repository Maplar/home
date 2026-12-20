<template>
  <div class="weather" v-if="weatherData.adCode.city && weatherData.weather.weather">
    <span>{{ weatherData.adCode.city }}&nbsp;</span>
    <span>{{ weatherData.weather.weather }}&nbsp;</span>
    <span>{{ weatherData.weather.temperature }}℃</span>
    <span class="sm-hidden">
      &nbsp;{{
        weatherData.weather.winddirection?.endsWith("风")
          ? weatherData.weather.winddirection
          : weatherData.weather.winddirection + "风"
      }}&nbsp;
    </span>
    <span class="sm-hidden">{{ weatherData.weather.windpower }}&nbsp;级</span>
  </div>
  <div
    class="weather"
    :class="{ clickable: !loading }"
    :title="loading ? undefined : '点击重新定位'"
    v-else
    @click="retryWeather"
  >
    <span>{{ statusText }}</span>
  </div>
</template>

<script setup>
import { getRegeo, getWeather, getOtherWeather } from "@/api";
import { Error } from "@icon-park/vue-next";

// 高德开发者 Key
const mainKey = import.meta.env.VITE_WEATHER_KEY;

// 天气数据
const weatherData = reactive({
  adCode: {
    city: null, // 城市
    adcode: null, // 城市编码
  },
  weather: {
    weather: null, // 天气现象
    temperature: null, // 实时气温
    winddirection: null, // 风向描述
    windpower: null, // 风力级别
  },
});

// 定位及加载状态
const loading = ref(false);
const statusText = ref("正在定位…");

// 获取浏览器当前位置
const getCurrentPosition = () =>
  new Promise((resolve, reject) => {
    if (!window.isSecureContext) {
      reject({ code: "insecure" });
      return;
    }
    if (!navigator.geolocation) {
      reject({ code: "unsupported" });
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: 15000,
      maximumAge: 10 * 60 * 1000,
    });
  });

// 是否为浏览器定位相关的错误
const isGeolocationError = (error) =>
  ["insecure", "unsupported"].includes(error?.code) || [1, 2, 3].includes(error?.code);

// 定位失败提示
const geolocationErrorMessage = (error) => {
  if (error?.code === "insecure") return "定位需要 HTTPS 环境，请点击重试";
  if (error?.code === "unsupported") return "当前浏览器不支持定位";
  if (error?.code === 1) return "定位权限被拒绝，请允许定位后点击重试";
  if (error?.code === 3) return "定位超时，请点击重试";
  return "暂时无法获取当前位置，请点击重试";
};

// 高德返回的直辖市 city 字段可能为空数组，此时用省份名称展示
const getAreaName = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean).join("");
  return typeof value === "string" ? value : "";
};

// 取出天气平均值
const getTemperature = (min, max) => {
  try {
    // 计算平均值并四舍五入
    const average = (Number(min) + Number(max)) / 2;
    return Math.round(average);
  } catch (error) {
    console.error("计算温度出现错误：", error);
    return "NaN";
  }
};

// 获取天气数据
const getWeatherData = async () => {
  if (loading.value) return;
  loading.value = true;
  try {
    if (!mainKey) {
      console.log("未配置，使用备用天气接口");
      statusText.value = "正在获取天气…";
      const result = await getOtherWeather();
      console.log(result);
      const data = result.result;
      weatherData.adCode = {
        city: data.city.City || "未知地区",
        // adcode: data.city.cityId,
      };
      weatherData.weather = {
        weather: data.condition.day_weather,
        temperature: getTemperature(data.condition.min_degree, data.condition.max_degree),
        winddirection: data.condition.day_wind_direction,
        windpower: data.condition.day_wind_power,
      };
    } else {
      // 使用浏览器定位获取真实位置
      statusText.value = "正在定位…";
      const position = await getCurrentPosition();
      const { longitude, latitude } = position.coords;

      // 经纬度逆地理编码，得到当前位置的行政区划
      statusText.value = "正在获取天气…";
      const regeo = await getRegeo(mainKey, longitude, latitude);
      if (regeo.status !== "1" || regeo.infocode !== "10000") {
        throw new Error(regeo.info || "位置解析失败");
      }
      const address = regeo.regeocode?.addressComponent;
      const city =
        getAreaName(address?.city) ||
        getAreaName(address?.province) ||
        getAreaName(address?.district);
      const adcode = address?.adcode;
      if (!city || !adcode) {
        throw new Error("未能解析当前位置");
      }

      weatherData.adCode = {
        city,
        adcode,
      };
      // 获取天气信息
      const result = await getWeather(mainKey, adcode);
      const live = result.lives?.[0];
      if (result.status !== "1" || !live) {
        throw new Error(result.info || "天气查询失败");
      }
      weatherData.weather = {
        weather: live.weather,
        temperature: live.temperature,
        winddirection: live.winddirection,
        windpower: live.windpower,
      };
    }
  } catch (error) {
    console.error("天气信息获取失败:", error);
    weatherData.adCode = { city: null, adcode: null };
    weatherData.weather = {
      weather: null,
      temperature: null,
      winddirection: null,
      windpower: null,
    };
    if (mainKey && isGeolocationError(error)) {
      statusText.value = geolocationErrorMessage(error);
    } else {
      statusText.value = "天气数据获取失败，点击重试";
      onError("天气信息获取失败");
    }
  } finally {
    loading.value = false;
  }
};

// 定位失败后可点击重试
const retryWeather = () => {
  if (!loading.value) getWeatherData();
};

// 报错信息
const onError = (message) => {
  ElMessage({
    message,
    icon: h(Error, {
      theme: "filled",
      fill: "#efefef",
    }),
  });
  console.error(message);
};

onMounted(() => {
  // 调用获取天气
  getWeatherData();
});
</script>

<style scoped>
.weather.clickable {
  cursor: pointer;
}
</style>
