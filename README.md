# 紫灯花海 · Violet Lantern Garden

浏览器中的 3D 花海漫游与角色陪伴场景。

在线体验：https://Wendy12345aa.github.io/violet-lantern-garden/

## 功能

- 春、夏、秋、冬，以及清晨、白昼、晚霞、夜晚。
- 角色步行、跑步、互动动作与亭中休息。
- 紫藤亭、月光湖、灯笼树；手动选择景点或自动游园。
- 湖岸避障、动态湖面倒影；操作栏默认收起。

## 本地运行

需要 Node.js，代码不需要安装 npm 依赖。

```sh
npm run dev
npm test
```

打开终端打印的本地地址。请通过 HTTP 运行，不要直接双击 index.html。

## 发布

GitHub Pages 从 main 分支根目录发布。推送更新到 main 后，GitHub 会自动重新部署。所有资源使用相对路径，可在项目子路径下加载。

## 结构

- app.js：场景、输入、动作与游园。
- flower-meadow.js：花海、季节与时段。
- garden-places.js / lake-reflection.js：景点与湖面倒影。
- rest-pose.js：坐姿与服装接触约束。
- navigation.js：湖岸碰撞与绕行。
- *.glb：网站实际使用的角色及对比模型。

## 素材与说明

Three.js r170，MIT，原文件保留许可标头。角色模型来自项目所有者及 Meshy；页面保留 Meshy 和 CC BY 4.0 署名。坐姿和长裙使用简化的骨骼与接触约束，仍可能出现局部交叠。

## 角色台词

角色会低频说一句场景相关短话，可在操作栏关闭。已通过安全代理接入 Gemini，优先复用缓存；代理不可用或达到限额时使用本地台词。代理和部署步骤见 [server/README.md](server/README.md)。只通过 GitHub Pages 发布，不同步 Space。

点击左下角“说句话”可手动触发一句台词；关闭“偶尔说话”后仍可手动触发。连续点击优先复用缓存，同样受调用冷却与每日上限限制。
