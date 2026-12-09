# 从现有项目提炼到组件库

这是一份可复用边界盘点，不是已完成迁移的清单。组件库采用独立实现，示例不含业务数据或应用私有代码。

| 样本 | 已观察到的模式 | 可以先接入什么 | 仍留在应用中 |
| --- | --- | --- | --- |
| Rex AI Tools | 暖纸底色、粗边框、朱砂主操作；已有按钮和骨架等原语 | 原生 Button、TextField、Segmented、Select、Slider、Skeleton；工具站先验证标准/狂野档 | API 倍率、额度计算、充值流程及微信端实现 |
| Rex Hugo | 独立 CSS token，硬边框、实体投影；正文需要安静 | CSS-only token，对照品牌差异后再映射卡片和标签 | 文章版式、生成模板、站点导航及现有构建规则 |
| AIOS Pro | 统一原语入口，按钮、表单、状态、骨架分离 | Button、Switch、Checkbox、Badge、Skeleton 的单页试用 | 会话状态、模型路由、附件逻辑、桌面 IPC |
| Huabu | 全局样式分层，画布、控制件、管理主题各有职责 | 从独立表单或参数面板试行，不替换画布皮肤 | 编辑器画布、导入进度任务、资产管理 |
| 小说阅读场景 | 设计稿明确要求降低正文内的触觉密度 | 克制档、书签类开关和输入框组合 | 阅读排版、章节导航和写作业务状态 |

建议先在工具站做一个可回退的页面级接入，再试 AIOS 参数面板；Hugo 首先只对接 token，不引入 React。迁移在应用内完成，不能让应用反向决定公共 API。

向 [Material UI 的主题定制](https://mui.com/material-ui/customization/theming/) 和 [Ant Design 的 token 分层](https://ant.design/docs/react/customize-theme/) 学习统一定制入口和渐进覆盖。一期不复制它们的 API、视觉或组件数量。
