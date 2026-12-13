import { site } from './site.config';
export { site };

// Only translated fields override the English defaults.
const zh = {
  campfire: {
    label: '篝火', tip: '火边坐坐', title: '火边坐坐',
    body: ['水壶已经架好了。拖动场景四处看看，或者选一条小路出发。'],
    links: [{ label: '翻阅日志', hotspot: 'tent' }, { label: '打开背包', hotspot: 'cases' }],
  },
  tent: { label: '帐篷', tip: '日志', title: '日志' },
  person: {
    label: '露营者', tip: '关于', title: '营地看守人',
    body: ['我喜欢收集沿途的色彩。帐篷里是随手记下的文字，画架上是舍不得忘记的风景。'],
    links: [{ label: '浏览相册', hotspot: 'easel' }],
  },
  cases: {
    label: '背包', tip: '项目', title: '背包里的小作品', body: ['旅途中的几次尝试。'],
    cases: [
      { title: '天空习作', meta: '像素画', body: '用几种颜色画下沿途的风景。' },
      { title: '林间日志', meta: '随笔', body: '树下过夜的几则短记。' },
    ],
  },
  easel: { label: '画架', tip: '相册', title: '相册' },
  dog: { label: '小狗', tip: '认识侦察兵', title: '侦察兵', body: ['它知道所有回营地的捷径，尤其是开饭的时候。'] },
};

const hotspots = Object.fromEntries(Object.entries(site.hotspots).map(([key, value]) => [key, { ...value, ...zh[key] }]));
const chinese = { ...site, hotspots };
export const getSite = locale => locale === 'zh-CN' ? chinese : site;
