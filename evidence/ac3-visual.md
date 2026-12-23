# AC3 视觉与可用性取证（摘要）

本页为复核导读；原始实测输出见 `evidence/ac3-layout.log`、`evidence/ac3-images.log`、`evidence/ac3-contrast.log`、`evidence/ac3-browser-style.log` 与 `evidence/ac2-e2e-ui.log`。下表的数字与结果均取自这些运行记录，不使用设计目标值替代实测。

## 自绘稿与页面截图

| 素材 | 规格（PNG 实读） | 字节 | 量化抽样：缩放后不同颜色数 |
| --- | --- | ---: | ---: |
| design/01-overview.png | 1440×900 RGB | 406971 | 7716 |
| design/02-catalogue.png | 1440×900 RGB | 367205 | 6491 |
| design/03-loan.png | 1440×900 RGB | 410633 | 8006 |
| design/04-dashboard.png | 1440×900 RGB | 386924 | 7912 |
| screenshots/index-desktop.png | 1440×900 RGB | 357686 | 6723 |
| screenshots/catalogue-desktop.png | 1440×900 RGB | 165041 | 3418 |
| screenshots/loan-desktop.png | 1440×900 RGB | 189897 | 3914 |
| screenshots/dashboard-desktop.png | 1440×900 RGB | 215942 | 4110 |
| screenshots/index-mobile.png | 375×812 RGB | 122616 | 8731 |
| screenshots/catalogue-mobile.png | 375×812 RGB | 77235 | 5267 |
| screenshots/loan-mobile.png | 375×812 RGB | 84464 | 5548 |
| screenshots/dashboard-mobile.png | 375×812 RGB | 99690 | 6452 |

四张自绘 SVG 均声明 1440×900 viewBox，并各有一张同尺寸 PNG。八张运行截图来自完成的功能与样式版本；像素包围盒覆盖整幅，非单色空白。两张桌面目录/借还台为长页面，截图视口固定 1440×900，完整内容可滚动。

## 布局、无溢出与外部依赖

- 桌面 1440×900：四页 scrollWidth = clientWidth = 1425，无横向溢出；文档高度依次 1375 / 5580 / 6820 / 1459。
- 手机 375×812：四页 scrollWidth = clientWidth = 360；文档高度依次 2295 / 15530 / 9983 / 2990；均无致命渲染块。
- 桌面计算样式：页头高 64px、主色 rgb(140,47,57)、页头文字 rgb(255,246,230)；正文 15px、系统无衬线栈；h1 为宋体优先衬线栈。
- 四页外部资源均为空数组；设计稿与页面字体走系统栈，不引 CDN、远程字体或远程图片。
- 总览页票券完整位于首屏 1440×900 内（top 150 / bottom 383），文案含“18 张在借”“5 张逾期”，逾期危险标识前景 rgb(158,38,38)、背景 rgb(249,224,222)。
- 目录三态计算色：可借 rgb(36,91,64)/rgb(228,240,231)；在借 rgb(122,76,10)/rgb(248,234,207)；维修 rgb(86,82,90)/rgb(236,233,236)。

## 令牌与对比度（CSS 变量实算）

正文墨色 #241B18 对底色 #F6EFE1 为 14.74:1；次级正文 #5E5148 对卡片面 #FFFDF8 为 7.52:1；朱砂主色上的奶油字 #FFF6E6 对 #8C2F39 为 7.59:1，对深色 #6B1F2A 为 10.56:1。三态语义色对各自浅底为 6.77 / 6.16 / 6.34，危险色 6.07，金色按钮文字 5.72。完整 15 组比值见原始日志。

## 设计与成品的边界

四张自绘稿先于成品并共享终稿色板、字体气质、卡片/票券语言与五张看板指标布局；成品以真实可运行内容落地，不逐像素复刻：设计稿内容安全边距为 72px，成品最大内容宽 1240px 加视口留白，桌面水平位置存在受控差异。该差异已记入交付复核的已知项，rubric 不宣称像素级重合。
