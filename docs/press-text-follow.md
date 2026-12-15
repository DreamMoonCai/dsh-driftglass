# 下压：底板倾斜 + 文字跟随

本文记录 `press-demo.html` 最终版与仓内现状（基线 `af040fb`）的差异，以及「文字跟着斜」开关的设计，供后续移植进插件。示例文件在仓库根目录，未提交。

## 1. 要解决的问题

现状是 `spotlight.ts` 把 `perspective(800px) rotateX/rotateY` 直接写在玻璃面板元素上，面板里的文字跟着做 3D 旋转。浏览器会先把整块面板栅格化成位图再旋转贴图，文字边缘被重新采样，倾斜时发虚。

在 Edge 无界面截图中测量（倾角 6°，指针在左下角，100% 缩放），以静止状态为 100%：

| 方案 | 文字跟随误差 | 文字笔画实心像素 |
|---|---|---|
| 整卡倾斜（仓内现状） | 0 | 49% |
| 按行跟随，带斜切（示例默认） | 2.3px | 75% |
| 按行跟随，不带斜切 | 3.5px | 89% |
| 整块跟随，不带斜切 | 4.0px | 88% |

跟随误差是文字实际位置与它在倾斜底板上应处位置之间的最大偏差。

## 2. 最终版与仓内现状的差异

### 2.1 分层

- 仓内：倾斜写在面板元素本身（`spot.style.transform`，见 `spotlight.ts` 第 619–622 行），玻璃画在 `::before` 上，文字是元素的子节点，三者一起转。
- 示例：拆成两层。底板 `.plate`（玻璃、边框、投影、光影渐变）做 3D 倾斜；文字层只做 2D 仿射变换（缩放、平移，可选斜切），文字不进入 3D 栅格化路径。

### 2.2 底板的 3D 变换

- 仓内：`perspective(800px) rotateX(-2·dy·tilt) rotateY(2·dx·tilt) scale(1)`，边缘外移受 `TILT_LIFT_BUDGET = 12` 限制，宽面板会按比例减小倾角。
- 示例：在旋转前加 `translateZ(-sink)`，`sink = 半宽·|sin(ry)| + 半高·|sin(rx)|`。底板上没有任何一点比静止时更靠近观察者，投影后的外框不会超出静止外框，所以示例里不再需要外移上限，倾角始终取满。

```js
const sink = halfW * Math.abs(Math.sin(ry)) + halfH * Math.abs(Math.sin(rx))
plate.style.transform = 'perspective(800px) translateZ(' + (-sink) + 'px) rotateX(' + rx + 'rad) rotateY(' + ry + 'rad)'
```

移植后 `TILT_LIFT_BUDGET` 与 `aqua.module.css` 第 183 行起为外移留的 `overflow-clip-margin` 可以重新评估；是否删除需在真实面板上确认，本文不下结论。

### 2.3 文字的 2D 跟随（新增）

用 `DOMMatrix` 搭出与底板相同的投影，对文字块内 5×3 个采样点做投影，再用最小二乘拟合一个 2D 仿射矩阵写给文字块：

```js
// a、d：缩放；e、f：平移；b、c：斜切，只在开关打开时保留
return {
  a: xu / uu,
  b: withShear ? yu / uu : 0,
  c: withShear ? xv / vv : 0,
  d: yv / vv,
  e: e / n,
  f: f / n,
}
```

跟随单位有两档：

- 按行：正文拆成每个渲染行一个 `span`，标题与每行各自拟合。跟随误差最小。
- 整块：整个文字容器拟合一次。

### 2.4 动画驱动

- 仓内：指针移动时写 `transition: none` 直接跟手；离开时恢复 CSS 的 `transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)`，`SETTLE_MS = 360` 后删除行内 `transform`。
- 示例：不用 CSS 过渡，由 `requestAnimationFrame` 每帧把指针状态向目标做指数逼近（跟手 `FOLLOW_MS = 40`，回弹 `RELEASE_MS = 90`），同一帧里同时算出底板与文字的变换。

改动原因：底板走 3D 插值、文字走 2D 插值，两套 CSS 过渡在回弹过程中会错开，看起来文字拖在底板后面。只要文字分层跟随，就必须由同一个状态逐帧驱动。

### 2.5 光影（新增）

示例在底板上加了随指针变化的光影，用来补强下压感：

- `--press-k`：下压强度，指针离中心越远越大，并随倾角缩放。
- `--press-angle`：`.plate::after` 渐变方向，指针一侧压暗，对侧提亮。
- `--sx` / `--sy`：投影向指针反方向偏移，最大 `SHADOW_SHIFT = 10` px，模糊半径随下压收紧。

移植时变量名改为 `--dsh-aqua-press-*` 前缀，与现有命名一致。

### 2.6 仅供测试、不移植

`?preview=`、`?shear=0`、`writeMetrics()` 与隐藏的 `#metrics` 只用于截图测量；页面上的模式单选与倾角滑块只用于演示。

## 3. 开关：文字跟着斜

### 3.1 行为

| 开关 | 文字层变换 | 观感 |
|---|---|---|
| 开 | 缩放 + 平移 + 斜切 | 文字跟着底板倾斜方向斜，贴合更好；斜切会重新采样，文字略软（示例测得 75%） |
| 关（取消文字倾斜） | 缩放 + 平移 | 文字只随底板下沉、偏移，不斜；清晰度接近静止（示例测得 89%） |

开关只影响文字层，底板的 3D 倾斜、光影、倾角与强度设置都不受影响。示例默认打开；插件里的默认值待定。

### 3.2 示例里的实现

```js
const withShear = mode() === 'line' && shearBox.checked
for (const el of followTargets()) el.style.transform = toMatrix(fitAffine(boxOf(el), map, withShear))
```

关闭时把仿射矩阵的 `b`、`c` 两项置 0。

### 3.3 移植到插件的接线

照现有 `pressSharp`（下压时保持文字清晰）的链路新增一个布尔设置，建议命名 `pressShear`：

| 位置 | 现有 `pressSharp` 的写法 | 新增内容 |
|---|---|---|
| `settings-store.ts` | 第 63、108、150、216 行：类型、默认值、同步 | `pressShear: boolean` 及同步行 |
| `theme-layer.ts` | 第 627 行 `PRESS_SHARP_KEY`，第 1289 行读、1301 行写本地存储，第 2432 行 `setPressSharp` | `PRESS_SHEAR_KEY = 'dsh.ui-aqua.pressShear'` 与读写、setter |
| `theme-layer.ts` | 第 3156、3179 行写 `--dsh-aqua-press-sharp` 及按区域后缀的版本 | 写 `--dsh-aqua-press-shear` 及区域后缀版本，区域取值规则同 `sharp`（自定义取区域值、预设取默认、跟随取全局） |
| `spotlight.ts` | 第 137 行 `pressTuning()` 读 `--dsh-aqua-press-sharp` | 同一函数里读 `--dsh-aqua-press-shear`，并入 `PressTuning` |
| `index.ts`、`page-props.ts` | `setPressSharp` 透传 | `setPressShear` 透传 |
| `region-pane.tsx` | 第 108–161 行全局与区域两张开关卡片 | 同样两张卡片 |
| `locales.ts` | 第 341–343、684–686 行 | 中英文文案，见下 |

文案建议：

```ts
'aqua.pressShear': '文字跟着倾斜',
'aqua.pressShearGlobalHint': '关闭后文字只随玻璃下沉，不跟着斜，更清晰；所有玻璃一起生效',
'aqua.pressShearRegionHint': '这一块自己的答案；只在自定义里生效',
```

```ts
'aqua.pressShear': 'Tilt text with the glass',
'aqua.pressShearGlobalHint': 'When off, text only sinks with the glass and stays sharper. Applies to every pane',
'aqua.pressShearRegionHint': 'This pane’s own answer; only read under Custom',
```

## 4. 移植时要处理的差异点

1. 按行跟随无法直接照搬。示例拆的是自己写的 `<p>`；插件面板里是宿主的 React 节点（对话正文、输入框），拆成每行一个 `span` 会破坏宿主渲染与编辑。插件里的跟随单位只能取面板的直接子块或整个内容区，实际效果接近表中「整块跟随」，跟随误差会比示例的 2.3px 大。
2. `::before` 不能写行内样式。底板 3D 要改成 JS 写 `--dsh-aqua-press-rx`、`--dsh-aqua-press-ry`、`--dsh-aqua-press-sink` 三个变量，由 `::before` 读取拼出 `transform`。光晕层 `[data-dsh-aqua-glow]` 也要读同一组变量，否则光晕不随底板倾斜。
3. 文字层的 2D `transform` 同样会让元素成为 `position: fixed` 后代的包含块。`liftFixedGuests` / `restoreFixedGuests`（侧栏标题栏按钮）要改为作用在承载 2D 变换的那一层上。
4. 回弹改成逐帧驱动后，`SETTLE_MS` 定时器与 `aqua.module.css` 中三条 `transition: transform 0.3s`（第 1743、2889、4830 行）要一起调整，否则 CSS 过渡与逐帧写入叠加。
5. 弹出层（`spotlight.ts` 第 698–761 行，`data-dsh-aqua-pressable`）是另一条写入路径，需要同样分层或保持现状，要单独决定。
6. `pressSharp` 的角度取整与撤光晕在文字不做 3D 后作用变小；斜切打开时文字仍会重新采样，暂时保留。
7. 现有注释与代码不一致：`aqua.module.css` 第 185 行和 `spotlight.ts` 顶部注释写的是 `scale(1.01)`，代码中 `SCALE_GROWTH = 0`。移植时顺带对齐。

## 5. 验证方法

1. 用 Edge 打开 `press-demo.html`，切换「按行跟随 / 整块跟随 / 整卡倾斜」与「文字跟着斜」，对比文字清晰度与贴合度。
2. 量化对比：`press-demo.html?preview=line&shear=0&dx=-0.5&dy=0.5` 这类地址会直接定格在指定下压状态，并把 `followError`（跟随误差，px）与 `plateCheck`（JS 投影与浏览器实际外框的偏差，示例中为 0.185px）写进隐藏的 `#metrics`，可用 `msedge --headless=new --dump-dom` 取出。
3. 移植后在 100%、125%、150% 三档屏幕缩放下各看一次；截图测量只覆盖了 100%。
