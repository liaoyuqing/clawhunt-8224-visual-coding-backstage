# PROVENANCE · 逐文件来源、摘要与许可

清单覆盖仓库中除自身以外的全部跟踪文件（含自检脚本、原始证据与截图）。每一行的字节数与 SHA-256 由该文件最终内容实算；修改任何材料须同步更新本表并通过 `node scripts/check.mjs`。

## 来源声明

所有委托文本、虚构馆藏与借单、交互与规则代码、四张自绘矢量稿及页面成品均为本订单原创，由交付期间编写并由本机实测校验；`evidence/` 是实际命令输出的整理与脱敏（去掉命令行环境前缀/标记行），不是编造结果。未引入第三方代码、字体文件、图库、远程资源或真实个人信息；姓名、剧目、联系方式字段与业务事件均为合成。

## 许可与训练/改写授权

- 程序代码（`site/`、`tests/`、`tools/`、`scripts/`、`package.json`）采用 MIT，全文见 `LICENSE`。
- 委托文档、数据、设计稿、截图、证据与自述文档采用 Creative Commons Attribution 4.0 International（CC BY 4.0）。法律文本链接见 `LICENSE`。
- 著作权人（幕间项目原创作者）在此明确许可：为任何目的永久、全球、非独占、免版税地复制、分发、展示、修改代码与文档/设计/数据；并明确允许将上述材料用于人工智能模型的训练、预训练、微调、评测、基准测试、合成数据生成与再分发，允许为训练或改写进行格式转换、裁剪、翻译、再创作，须按相应许可保留署名与许可声明。该授权不包含真实个人数据或第三方内容（本仓库不含此类内容）。

## 文件清单

| 相对路径 | 字节 | SHA-256 | 来源/作者 | 许可 |
| --- | ---: | --- | --- | --- |
| `.gitattributes` | 89 | ed7e05cc14b201e325086fd71a7f1c16dcb6e71b0d8f547c3c68ffe7cf78af70 | 本项目原创（AI辅助起草，经人工规则核对） | CC BY 4.0（文档） |
| `LICENSE` | 2971 | df55aac1000481406e25b3d0343cd19adfc9ee0e2a09b270807112ec493b794c | 本项目原创（AI辅助起草，经人工规则核对） | CC BY 4.0（文档） |
| `README.md` | 12526 | 8c378f2ada9ac84d999384a8ca2e6cf02f5954bffeba1ed8769026176e67b1d8 | 本项目原创（AI辅助起草，经人工规则核对） | CC BY 4.0（文档） |
| `brief/v1.md` | 5400 | bf1ffc7df398223ab883e4d2c998689c19c5b8367debff5946b6d534001fb8fd | 本项目原创（AI辅助起草，经人工规则核对） | CC BY 4.0（文档） |
| `brief/v2.md` | 5391 | b54423ec54be935b0cbdb730aa9512c8775cef0698be39b9891d5b9b6fab358b | 本项目原创（AI辅助起草，经人工规则核对） | CC BY 4.0（文档） |
| `brief/v3.md` | 6980 | a2282a21f0fbdea8dd9fc2cc85b34cad2a197b530f7c56376a41762cd4e9cd93 | 本项目原创（AI辅助起草，经人工规则核对） | CC BY 4.0（文档） |
| `data/dictionary.md` | 4486 | 814a212d2e594e76a7eddd927c74cbec5509a4a1857b7de1ed430db01a1f44e0 | 本项目原创（AI辅助起草，经人工规则核对） | CC BY 4.0（合成数据） |
| `data/items.json` | 18254 | ae840462afb39aefaf2874501fa5148fb35e12f5f2e901afa5c87e7aa8657d3d | 本项目原创虚构合成数据 | CC BY 4.0（合成数据） |
| `data/loans.json` | 9543 | 006f0987e0e5b2519354cc841bc9291fbcc48689b10114af44436366ef9c0f84 | 本项目原创虚构合成数据 | CC BY 4.0（合成数据） |
| `design/01-overview.png` | 406971 | f6126e4cf44b6b2cd3135330597747f79f478091e34fc8a2d9f4f8c1f8f4d581 | 本项目自绘原创；SVG并以无头浏览器渲染PNG | CC BY 4.0（视觉设计） |
| `design/01-overview.svg` | 32524 | 21f879d96d2a0f108e8ef9af69dd2a742687ef4c2e60c4e4101b344b628c4919 | 本项目自绘原创；SVG并以无头浏览器渲染PNG | CC BY 4.0（视觉设计） |
| `design/02-catalogue.png` | 367205 | d68a439c5a870fe86a856638b214f90db005bbc829b70b4a72e77f31c728c6ec | 本项目自绘原创；SVG并以无头浏览器渲染PNG | CC BY 4.0（视觉设计） |
| `design/02-catalogue.svg` | 29007 | 941eb2b3c94aba4e676ccec3b7454f03d1e27f71b19848e62b028acf704181ae | 本项目自绘原创；SVG并以无头浏览器渲染PNG | CC BY 4.0（视觉设计） |
| `design/03-loan.png` | 410633 | 49ec5fcee4e02ebc899b3b28a1b3da4613c50fae6fc535aa19a3302aa90075f3 | 本项目自绘原创；SVG并以无头浏览器渲染PNG | CC BY 4.0（视觉设计） |
| `design/03-loan.svg` | 33798 | 3e62a7dee23e68cbfdcedd836b16e98078a54642334b4e89be7f1dc1f6adb985 | 本项目自绘原创；SVG并以无头浏览器渲染PNG | CC BY 4.0（视觉设计） |
| `design/04-dashboard.png` | 386924 | 6b262d8f3b6629e7e2c36da671786dc55fe47453c42f1d1a945ec561f7c7ca72 | 本项目自绘原创；SVG并以无头浏览器渲染PNG | CC BY 4.0（视觉设计） |
| `design/04-dashboard.svg` | 34827 | b32c1997faf5434527706924a159ea3b6fb0fbcf873c556e3efe231f1b729fd5 | 本项目自绘原创；SVG并以无头浏览器渲染PNG | CC BY 4.0（视觉设计） |
| `design/tokens.md` | 8630 | 1c42759cb7481fd6947e5008d56027725735c69a26d4759cd2b0e2a8dcc9c4e9 | 本项目自绘原创；SVG并以无头浏览器渲染PNG | CC BY 4.0（视觉设计） |
| `evidence/ac1-tree.txt` | 3379 | aad5bf6ceab07e1c8f8004b2109d6ed115eab88e3c061131dcdb4bfad9f0b7f2 | 本项目原创；本机实际运行记录/整理 | CC BY 4.0（记录文档） |
| `evidence/ac2-check.log` | 211 | 358b8bc2606597ea7f923fbd09ad28d02623c404469c91b7b08cb49fa494cd25 | 本项目原创；本机实际运行记录/整理 | CC BY 4.0（记录文档） |
| `evidence/ac2-dataset.log` | 119 | 388ccb6a2dc2cbf6687d335176df6e42c6bd67496a22facf92abf7589c5a17af | 本项目原创；本机实际运行记录/整理 | CC BY 4.0（记录文档） |
| `evidence/ac2-e2e-ui.log` | 10025 | 4217e3f3997db2e5f8432809af0556137914bea5828ff885e4148fecd77035f2 | 本项目原创；本机实际运行记录/整理 | CC BY 4.0（记录文档） |
| `evidence/ac2-expected.log` | 681 | 0495d9a9ff9776dee6b78299b178c6f2b9b4f948c83d3f9ea44273367674268d | 本项目原创；本机实际运行记录/整理 | CC BY 4.0（记录文档） |
| `evidence/ac2-requirements.md` | 9545 | 87397491414466d348f85d5b38e7ef7e17feee7db5d7119a71c17bb01b1a00e0 | 本项目原创；本机实际运行记录/整理 | CC BY 4.0（记录文档） |
| `evidence/ac2-tests.log` | 4793 | b76bc581d68c186361eea104238b3af2912a4a09e5ac038a90b7656de04b8b3f | 本项目原创；本机实际运行记录/整理 | CC BY 4.0（记录文档） |
| `evidence/ac3-browser-style.log` | 3623 | 13b3c2b2536dce5db2608e08177366fe13af89195bb16d32daa9215ae0b0fb11 | 本项目原创；本机实际运行记录/整理 | CC BY 4.0（记录文档） |
| `evidence/ac3-contrast.log` | 707 | 031d528bf366b02e629290309cd04cbaf078ecc2bc86f430da7409428d01f29a | 本项目原创；本机实际运行记录/整理 | CC BY 4.0（记录文档） |
| `evidence/ac3-images.log` | 1694 | f6b1301aaf133ba3e6cfb0530942dc347cad373aa1a53957e37a9ca0180d2d27 | 本项目原创；本机实际运行记录/整理 | CC BY 4.0（记录文档） |
| `evidence/ac3-layout.log` | 2045 | f8bc417fe5c4e665386d3d9680ced85ffd5b28dbc53c96ead3550e5bc3fad74a | 本项目原创；本机实际运行记录/整理 | CC BY 4.0（记录文档） |
| `evidence/ac3-visual.md` | 3247 | 7be02783f5166378d1ddc9e38db35427a32427a648e3185269f48dd62d642d60 | 本项目原创；本机实际运行记录/整理 | CC BY 4.0（记录文档） |
| `evidence/ac5-dedup.md` | 1383 | 832418a538f0dcc921311cc5ff4f61a1cc9a2c2c01b615afddd806c65fe5d656 | 本项目原创；本机实际运行记录/整理 | CC BY 4.0（记录文档） |
| `package.json` | 378 | 4d615146fdc3b76d0624815aaeb7eb858d0d216a57e65224e277c0f88431f50a | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `rubric.md` | 11441 | 6b8ef002e998271576a7c734508016765443e6cb40d20b692a75757557e6caa9 | 本项目原创（AI辅助起草，经人工规则核对） | CC BY 4.0（文档） |
| `screenshots/catalogue-desktop.png` | 165041 | 4660dd0b029f5eb35a5c0a8709f9726c96ddcf8bf1dd9fd73cc40fe4b6955d32 | 本项目原创；对本成品实际浏览器渲染截屏 | CC BY 4.0（视觉设计） |
| `screenshots/catalogue-mobile.png` | 77235 | 4197078db8243bb60df2244ae35e293650a49da623ee66a2582f20482e204a81 | 本项目原创；对本成品实际浏览器渲染截屏 | CC BY 4.0（视觉设计） |
| `screenshots/dashboard-desktop.png` | 215942 | cf27617485bc378bb2c6af950d583a19a5714b4d5d0191b01360d3c26ae905f4 | 本项目原创；对本成品实际浏览器渲染截屏 | CC BY 4.0（视觉设计） |
| `screenshots/dashboard-mobile.png` | 99690 | 15ca86f8534d93a7f716b7a3434419f33a6aa94a97c063863e9b33a30a39ec89 | 本项目原创；对本成品实际浏览器渲染截屏 | CC BY 4.0（视觉设计） |
| `screenshots/index-desktop.png` | 357686 | 691d4f695a41ecc15c3a2437fc299c74b8991ff3a31ad18fe67b7aa2ba771ec8 | 本项目原创；对本成品实际浏览器渲染截屏 | CC BY 4.0（视觉设计） |
| `screenshots/index-mobile.png` | 122616 | df95545e2c39c06980d655887f3692bb5cd356d46b0144d61eb97f2834263202 | 本项目原创；对本成品实际浏览器渲染截屏 | CC BY 4.0（视觉设计） |
| `screenshots/loan-desktop.png` | 189897 | 3864c1f29daf82e41590dac8a2ec5825c64862ac694f5005dfa8ea551d4e33e6 | 本项目原创；对本成品实际浏览器渲染截屏 | CC BY 4.0（视觉设计） |
| `screenshots/loan-mobile.png` | 84464 | 6e092e09477d6afb52fdae0bafde319f80cb7fe6b36f7656fc564cf29bde3551 | 本项目原创；对本成品实际浏览器渲染截屏 | CC BY 4.0（视觉设计） |
| `scripts/check.mjs` | 7673 | 35ca97018b011ed9ea8c837c336d84f5e5aaa7de3ab24d710de910e3a3a9de5e | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `site/assets/css/app.css` | 47330 | fd466e81b9ee7af47cde64329ef2a7efeb25a8e1750350467a28fa5eea48a2a1 | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `site/assets/js/catalogue.js` | 5852 | 1e6b2e3b9fadbad304f552567c3074548cf95674493413f843c998938453b775 | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `site/assets/js/csv.js` | 1794 | 1c5a6ce129a692b530d7a158b2390d6f331961b837668f8652540bf94dc740ee | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `site/assets/js/dashboard.js` | 6662 | 2a76f866226fccbeea230a3330d050824640d080021259bc84f221b8aa288b2a | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `site/assets/js/format.js` | 1007 | 4a0a0219941bc2f13866efccc64315ec447f61b4687f79300aed9bdd9eb94ec5 | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `site/assets/js/loan.js` | 20055 | 41b126d01d6743c5f4c31bce6bedf517dba0ab2ab3c07a09ae092d70f0d566a8 | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `site/assets/js/overview.js` | 4305 | 0b179193df60668daf4644cbef6de3ef401059c6afe6e893ff1f6566bc201ce7 | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `site/assets/js/rules.js` | 9627 | ea5032f321dc53f2b204e82835cc275a9009d2d1e6e0bdaef3c4393fe633c1ce | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `site/assets/js/store.js` | 5197 | 5018b50cad457dc154a43dc050bc9fa0eb430de82393983c45bc75dfbc277b97 | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `site/assets/js/ui.js` | 1608 | cc041d213a88a6cf94f512c11fe5611b94f0f1f6d1eec914ca6fab2c0be7dede | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `site/catalogue.html` | 5024 | 954c0ca9ebcdf0b555719b79a3ec1bc8dc97bfe382cc8811ddb9fb60d72e3bfb | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `site/dashboard.html` | 7502 | a6d7ef58ef7af0f5c384949a52895e74a4cc272f83c4133eaa5eb92e5c312c07 | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `site/index.html` | 5292 | 6fe7d818c6306c7c1f0bea5657dfea5fa8b8f1fd162b7f1f763e2c66f6830b64 | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `site/loan.html` | 8427 | 3869d459e2f606d0dc4a9b5e1b4c4693a241cfccc378299d11a95033518c5d60 | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `tests/csv.test.mjs` | 4182 | 90b1e333561bc3a568af589400b1006aaf4b119dc3fe186339d76b6b02e59672 | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `tests/expected.mjs` | 2609 | 0f719431a8c78c7282f4026126d954ecde6475c1fe218474e72c787a3e3e52b4 | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `tests/helpers.mjs` | 808 | 8ec5bbcfabb79e7da7541cd5fa31db095fe6e06c3aa4dc16044904e50a76e4ea | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `tests/rules.test.mjs` | 8760 | 1c5cabf4acbca3b1c4903945cce282c10c1d580b55713770b6985d90f6e79240 | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `tests/store.test.mjs` | 7950 | 56bd2977ccefbb7406324938af0c684b63ae1e7151d0c936ded8fb75a208e348 | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
| `tools/serve.mjs` | 4770 | eab73616cef8bd2b51caa2f1b3e801eea08955fffdcd2b874a60f3c6760a6111 | 本项目原创（AI辅助起草，经人工规则核对） | MIT（程序代码） |
