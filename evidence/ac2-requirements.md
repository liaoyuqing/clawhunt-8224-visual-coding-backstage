# AC2 需求逐条核对 · 36 条

核对口径：下表按提交进仓库的 v1/v2/v3 原文逐条对应到产物与证据；最终数值以统计日 2026-03-16 种子或明示操作序列为准。所有证据路径相对于仓库根。

| 需求 | 实现/实测摘要 | 证据 |
| --- | --- | --- |
| R1-01 | items.json 读入 60 件，唯一编号、类型/类别/标价/位置/成色/标签/维修字段齐；运行与数据集日志实测60、道具36、服装24、9类。 | brief/v1.md；evidence/ac2-dataset.log；evidence/ac2-expected.log |
| R1-02 | 目录60卡显示编号、名称、三态、类别、标价、地点、成色与标签；实测成色集合仅成色良好/轻微使用痕迹/明显旧化。 | evidence/ac2-e2e-ui.log（seed.catalogue）；site/assets/js/catalogue.js |
| R1-03 | 关键词不区分大小写匹配编号/名称/类别/类型/位置/标签；实测台灯命中2件，清除还原60件。 | evidence/ac2-e2e-ui.log（catalogue.*）；site/assets/js/catalogue.js |
| R1-04 | 类别下拉×三态页签×关键词取交集；实测计数60/30/26/4、押金¥4224，台灯+可用仅P-002；活数量、空态与清除入口、查询串回填均在实现中。 | site/assets/js/catalogue.js；evidence/ac2-e2e-ui.log |
| R1-05 | 状态判定维修优先，其次存在未还明细即在借，否则可用；目录计数30/26/4与规则测试、总览/看板一致。 | site/assets/js/rules.js；evidence/ac2-tests.log；evidence/ac2-e2e-ui.log |
| R1-06 | 四项字段与明细校验；空表单逐项提示不写台账；去空白、必填、借用人≤20、剧目≤30、借出≤统计日、到期>借出、至少一件均在共享校验及测试。 | brief/v1.md；site/assets/js/rules.js；evidence/ac2-tests.log；evidence/ac2-e2e-ui.log（form.*） |
| R1-07 | 勾选区列60件可按编号/名称/类别/类型/地点过滤；仅可用可勾，种子可用30、已禁用在借/维修并给原因；已选实时件数与押金。 | site/assets/js/loan.js；evidence/ac2-e2e-ui.log（loan.created） |
| R1-08 | 合法提交得L-2026-031；每件qty1、returnedAt空；实测选C-004+C-007提示2件¥222、库存可选由30变28，存储立刻在借。 | evidence/ac2-e2e-ui.log（form.filled、loan.created）；evidence/ac2-tests.log |
| R1-09 | localStorage持久化，无缓存用种子；新单后跳页/刷新状态保持；同请求标识幂等仅建一张单，测试通过。 | site/assets/js/store.js；evidence/ac2-e2e-ui.log；evidence/ac2-tests.log |
| R1-10 | 借还台在借/已归还切换，显示总数、在借、已归还；卡片含号/人/剧目/日期/逐件状态；全部归还只关闭不删除。 | site/assets/js/loan.js；evidence/ac2-e2e-ui.log（closed.tab）；evidence/ac2-tests.log |
| R1-11 | 原生HTML/CSS/ES模块，仅Node内置静态服务器；package无第三方依赖；浏览器四页--外部资源均0，无CDN/远程字体/图片。 | tools/serve.mjs；package.json；evidence/ac3-browser-style.log |
| R1-12 | 四页共享语义页头/nav/当前项、表单标签、状态播报、焦点；1440×900与375×812四页实测scrollWidth=clientWidth、无致命块。 | site/*.html；site/assets/css/app.css；evidence/ac3-browser-style.log；evidence/ac3-layout.log |
| R2-01 | 单件押金 ceil(price×30%)；实测180→54、240→72、85→26；目录、借出与台账显示均为计算值，不可手改。 | site/assets/js/rules.js；evidence/ac2-dataset.log；evidence/ac2-tests.log |
| R2-02 | 借单押金为创建明细之和；实测L-031为117+105=222；看板未还件押金由种子1811＋222−已还件90=1943。 | evidence/ac2-e2e-ui.log（loan.created、dynamic.dashboard）；evidence/ac2-tests.log |
| R2-03 | 逾期天数按UTC日期自然差max(0,归还−到期)，到期日当天0；跨月/非法日期单测通过。 | site/assets/js/rules.js；evidence/ac2-tests.log；evidence/ac2-e2e-ui.log（calc.*） |
| R2-04 | 逐件min(押金,日数×5)，未还按统计日、已还锁定；试算实测3天15/封顶10/提前0；L-013三笔15+0+30=45。 | site/assets/js/rules.js；evidence/ac2-e2e-ui.log（calc.*、closed.tab）；evidence/ac2-tests.log |
| R2-05 | 维修优先锁定、在借不可重复借；到期<统计日且未还方为逾期，全部还清才已归还；目录/总览/看板同源。 | site/assets/js/rules.js；evidence/ac2-tests.log；evidence/ac2-e2e-ui.log |
| R2-06 | 总览首页票券/统计条实测18张在借26件、逾期5最久6天、本周8、可用30即50.0%。 | site/index.html；evidence/ac2-e2e-ui.log（seed.overview）；evidence/ac3-layout.log |
| R2-07 | 总览逾期表5行L-013至017降序、费用60/40/25/20/10；含借用/剧目/件数/到期/天数/应收/押金与借还台链接；空态在实现。 | site/assets/js/overview.js、rules.js；evidence/ac2-e2e-ui.log（seed.overview、seed.dashboard） |
| R2-08 | 本周到期窗口统计日起含首尾03-16至03-22且未全部归还；实测8行L-018至025升序；更晚新单L-031到期03-23不入窗口，动态看板本周仍8。 | site/assets/js/rules.js、overview.js；evidence/ac2-e2e-ui.log（seed.overview、dynamic.dashboard） |
| R2-09 | 独立试算器实测默认3天¥15说明未封顶、押金10时封顶、提前0天¥0、非法日期破折号可读提示；只读草稿不调用建单/归还存储。 | site/assets/js/loan.js；evidence/ac2-e2e-ui.log（calc.*） |
| R2-10 | 跨页持久层同源；loan/catalogue/dashboard/overview监听storage并重新加载，看板pageshow也刷新。浏览器已实测刷新后L-031可见及状态跨页一致（含另一标签页变更观测）。 | site/assets/js/*.js；evidence/ac2-tests.log |
| R2-11 | 字段错误邻接、失败保留输入不建半单、toast状态播报；空态覆盖无结果/无逾期/无到期/无历史；损坏缓存回退种子测试通过。 | site/assets/js/store.js、ui.js、loan.js；evidence/ac2-tests.log；evidence/ac2-e2e-ui.log（form.blankErrors） |
| R2-12 | 共享纯规则模块由页面与Node测试共导入；node --test 实测26通过0失败，覆盖日期、押金、逾期、封顶、状态、汇总、幂等、持久与重置。 | site/assets/js/rules.js；tests/*.test.mjs；evidence/ac2-tests.log |
| R3-01 | 按件返回草稿与校验，空选/重复/不在未还清单/已关闭均拒绝，先验证后落盘；页面已还可再审不回，界面只允许未还件独立勾选。 | site/assets/js/store.js、loan.js；evidence/ac2-tests.log；evidence/ac2-e2e-ui.log（partial.*） |
| R3-02 | 归还日默认2026-03-16、合法借出日至统计日含首尾；早于借出/晚于统计日/非法拒绝，tests覆盖边界；日期只用于本次提交。 | site/assets/js/store.js、loan.js；evidence/ac2-tests.log；evidence/ac2-e2e-ui.log |
| R3-03 | L-013先03-13还P-001锁定3天¥15；未还C-021仍6天¥30，03-16结清该件¥30；最终累计15+0+30=¥45。 | evidence/ac2-e2e-ui.log（partial.*、finalReturn.*、closed.tab）；evidence/ac2-tests.log |
| R3-04 | 首还后仍在借并标部分归还、未还1/3；P-001立即恢复可选（enabled30→28→29），C-021结清后可选变30；全清自动关闭入历史并可再借测试通过。 | evidence/ac2-e2e-ui.log（partial.after、finalReturn.after）；evidence/ac2-tests.log |
| R3-05 | 看板五卡种子18/5/75.0%/¥1811/30；操作后实测18/4/69.2%/¥1943/30并副标题更新（在外26、本周到期8、应收95、已还13按时9、可用率50.0%）。 | evidence/ac2-e2e-ui.log（seed.dashboard、dynamic.dashboard） |
| R3-06 | 按时率=已关闭中每件归还≤到期张数/已关闭张数；实测种子9/12=75.0%，L-013晚还结清后9/13=69.2%，副标题同步；无关闭时分母保护在实现。 | site/assets/js/rules.js、dashboard.js；evidence/ac2-e2e-ui.log；evidence/ac2-tests.log |
| R3-07 | 看板9类库存构成加总30/26/4；账龄5张费用60/40/25/20/10合计155与顶部逾期卡副标题一致；操作后4张应收与账龄均95。 | site/assets/js/dashboard.js；evidence/ac2-e2e-ui.log；evidence/ac2-tests.log |
| R3-08 | 最近归还原种子6行倒序，操作后首行L-013/03-10到期/03-16结清/累计45并标逾期；页面六条口径与v3最终版标识在dashboard.html。 | site/dashboard.html、dashboard.js；evidence/ac2-e2e-ui.log（dynamic.recent） |
| R3-09 | CSV导出11列、编号升序、状态三选一、费用实时；实测下载种子4416字节30数据行、动态4600字节31数据行，BOM+全CRLF；逗号/引号/换行转义与文件名单测通过。 | site/assets/js/csv.js；evidence/ac2-e2e-ui.log（seed.csv、dynamic.csv）；evidence/ac2-tests.log |
| R3-10 | 重置实测恢复30种子、KPI18/5/75.0%/1811/30、账龄155并提示统计日；清请求映射由测试覆盖，其他标签页storage监听自动重载。 | site/assets/js/dashboard.js；evidence/ac2-e2e-ui.log（reset.*）；evidence/ac2-tests.log |
| R3-11 | 最终色板令牌与四自绘SVG/PNG交付；浏览器实测页头64px主色、宋体标题/无衬线正文、对比14.74、外部资源0、8截图尺寸正确与双视口无溢出。 | design/；design/tokens.md；evidence/ac3-browser-style.log；evidence/ac3-contrast.log；evidence/ac3-layout.log；evidence/ac3-images.log |
| R3-12 | v1-v3原文、口述冲突v3优先、合成数据无真实个人；check.mjs、26测试、PROVENANCE逐文件SHA/许可与训练改写授权、8截图、真实日志均随仓库；复测命令见README。 | brief/；rubric.md；PROVENANCE.md；LICENSE；scripts/check.mjs；evidence/ |
