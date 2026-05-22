# 东武刘氏家谱网站规划

## 1. 文档现状

来源文件为 `家谱 - 2020.10.12.doc`，已用系统工具抽取为文本。文档共约 25 页，可识别家谱正文约 450 个人物条目，覆盖始祖到十六世。

按世代粗略统计：

| 世代 | 条目数 |
| --- | ---: |
| 1-4 世 | 4 |
| 5 世 | 2 |
| 6 世 | 3 |
| 7 世 | 4 |
| 8 世 | 17 |
| 9 世 | 63 |
| 10 世 | 155 |
| 11 世 | 70 |
| 12 世 | 69 |
| 13 世 | 16 |
| 14 世 | 27 |
| 15 世 | 13 |
| 16 世 | 7 |

文档结构特点：

- 标题和序文：`东武刘氏家谱`、`诸城刘氏族家谱序`。
- 源流：始祖福自明弘治年间由安徽砀山县大刘庄迁山东诸城逄戈庄。
- 人物条目格式大致为：`八世9：统勋。字：尔钝。号：延清。... 子二：墉、堪。女一人。`
- 常见字段：世代、排行编号、姓名、字、号、职官/功名、生卒或享年、忌日、配偶、侧室、葬地、居住地、子女、女儿数量、迁徙说明、备注。
- 关系复杂点：`出嗣`、`嗣子`、`养子`、`无后`、`迁外`、`只记录某支之后`。这些需要作为关系类型和备注保存，不能简单丢掉。

## 2. 产品目标

第一版做成可浏览、可检索、可持续整理的家谱网站：

- 首页展示可缩放、可折叠的家谱树。
- 点击人物节点进入详情页。
- 人物详情展示原文、结构化字段、父子关系、配偶、子女、所属支派。
- 支持按姓名、字、号、居住地、葬地、官职关键词搜索。
- 支持完整后台增删改查，修正 OCR/抽取错误、补充现代家族成员、维护隐私可见性。
- 支持每一代人的居住地地图点展示。
- 支持底部年份滑块，按公历年份查看人物现住址、迁徙位置或某一时期的居住分布。

## 3. 推荐技术栈

建议采用全栈 TypeScript：

- 前端：Next.js + React + TypeScript。
- 家谱树：React Flow 或 D3。第一版推荐 React Flow，交互、拖拽、缩放和节点点击更省心。
- 后端：Next.js API Routes 或 NestJS。第一版可以先用 Next.js API Routes，后续复杂再拆服务。
- 数据库：PostgreSQL。
- ORM：Prisma。
- 导入脚本：Node.js/TypeScript，先从 `extracted/genealogy.txt` 解析，保留原文。

如果希望部署简单，也可以 SQLite 起步，但家谱后续关系和检索会越来越复杂，正式版更建议 PostgreSQL。

## 4. 数据库设计

核心表建议如下。

### people

人物主体表。

字段：

- `id`
- `surname`，默认 `刘`
- `given_name`
- `display_name`
- `generation`，世代数字，始祖为 1
- `generation_label`，如 `八世`
- `sequence_in_generation`，如 `八世9`
- `courtesy_name`，字
- `art_name`，号
- `gender`，默认 `male`，女儿若以后补全可单独建人物
- `birth_date_text`
- `death_date_text`
- `age_at_death`
- `death_anniversary_text`，忌日原文
- `burial_place`
- `residence`
- `biography`
- `raw_entry`
- `source_doc`
- `confidence`，自动解析置信度
- `created_at`
- `updated_at`

### relationships

人物关系表，兼容亲生、嗣子、出嗣、养子等。

字段：

- `id`
- `from_person_id`
- `to_person_id`
- `relationship_type`
- `note`
- `source_text`

关系类型：

- `biological_parent`
- `adoptive_parent`
- `heir_parent`
- `spouse`
- `concubine`
- `child_mentioned`
- `daughter_count`
- `no_descendants`

### places

地点表，用于居住地、迁徙地、葬地、籍贯等地图展示。

字段：

- `id`
- `name`，如 `山东省诸城市`
- `short_name`，如 `诸城`
- `place_type`，`residence`、`burial`、`origin`、`migration`、`unknown`
- `province`
- `city`
- `county`
- `town`
- `village`
- `address_text`
- `display_level`，默认 `city`，表示前台只展示到城市级别
- `longitude`
- `latitude`
- `geocode_status`，`pending`、`matched`、`manual_confirmed`、`ambiguous`
- `note`

地图只需要大概位置，第一版统一按城市级别展示。原文里的村庄、墓地、街道保存在 `address_text` 或备注中，不在公开地图上精确打点。

### person_locations

人物与地点的时间关系表。地图和年份滑块主要依赖这张表。

字段：

- `id`
- `person_id`
- `place_id`
- `location_type`，`birth_place`、`residence`、`current_residence`、`migration`、`burial`
- `start_year`
- `end_year`
- `year_text`，保留原文年份，如 `明弘治年间`、`47年参加革命`
- `is_current`
- `source_text`
- `confidence`
- `note`

说明：

- 古代年号先保留 `year_text`，能换算的再补 `start_year/end_year`。
- 现代成员如果有明确出生年、毕业年、工作地、退休地、现居地，可以录成多条时间地点记录。
- 地图滑块以 `start_year <= 当前滑块年份 <= end_year` 或 `is_current=true` 过滤。

### spouses

配偶信息可以先独立保存为文本记录，后续若要给配偶建人物，再关联 `people`。

字段：

- `id`
- `person_id`
- `name_text`
- `spouse_type`，`wife`、`second_wife`、`concubine`
- `honorific`
- `note`

### branches

支派信息。

字段：

- `id`
- `name`
- `ancestor_person_id`
- `description`

示例：

- 七世长支桢公后
- 七世二支果公后
- 七世三支棨后
- 七世四支棐公后
- 统勋公后
- 鸿文公后

### import_issues

导入异常表，用来人工校对。

字段：

- `id`
- `line_number`
- `raw_text`
- `issue_type`
- `suggested_fix`
- `status`

常见异常：

- 生僻字或括注字，例如 `寻（左加土）`
- 同名重复，例如不同支派都有 `均`
- `出嗣` 指向不明确
- 子女名只出现一次，未形成独立条目

### audit_logs

后台增删改查操作日志。

字段：

- `id`
- `actor_id`
- `entity_type`
- `entity_id`
- `action`，`create`、`update`、`delete`、`restore`
- `before_json`
- `after_json`
- `created_at`

### users

后台用户表。

字段：

- `id`
- `name`
- `email`
- `password_hash`
- `role`，`admin`、`editor`、`viewer`
- `created_at`

## 5. 页面规划

### 首页：家谱树

首屏就是家谱树，不做营销页。

功能：

- 从始祖 `福` 开始展示。
- 节点显示：姓名、世代、字/号的简短信息。
- 支持缩放、拖拽、按支派折叠。
- 节点颜色区分：普通人物、名人/高官、迁出、无后、嗣出/嗣入。
- 顶部搜索框可快速定位人物。
- 左侧或顶部筛选：世代、支派、居住地、是否有后。

### 地图视图：世代居住地

可以做成首页右侧/下方切换视图，也可以独立路径 `/map`。

功能：

- 地图点按城市展示每一代人的居住地、现住址、迁徙地、葬地的大概位置。
- 颜色按世代区分，形状按地点类型区分。
- 点聚合：同一城市多人自动聚合，点击展开人物列表。
- 筛选：世代、支派、地点类型、是否现住址。
- 点击地图点后，右侧显示该地点相关人物列表。
- 点击人物后进入人物详情页。

地图底部增加时间滑块：

- 滑块范围优先建议 `1400-当前年份`，当前年份为 2026。
- 对古代年号不确定的记录，以“未知年份”单独开关显示。
- 拖动年份时，地图只显示该年份仍有效的居住/迁徙记录。
- 现代成员可按准确公历年显示现住城市变化，不展示精确地址。
- 支持播放按钮，自动按年份播放家族迁徙分布。

地图技术建议：

- 因为只需城市级大概位置，第一版可以用开源城市坐标库或内置城市经纬度表，不必依赖精确地图地理编码。
- 地图底图可用 MapLibre GL + OpenStreetMap，也可以用高德/腾讯地图。
- 推荐第一版先做城市级坐标表：诸城、青岛、徐州、南京、北京、任丘、台北、东北相关城市等，后续缺哪个城市再后台补。

### 人物详情页

路径示例：`/people/:id`。

模块：

- 基本信息：姓名、世代、字、号、享年、忌日。
- 关系：父、嗣父/养父、配偶、子女。
- 生平：功名、官职、迁徙、居住地。
- 墓葬：葬地。
- 地点时间线：出生地、曾居地、现住址、迁徙地、葬地。
- 原文：展示该人物在 Word 中的完整条目，便于校对。
- 相邻导航：上一世父辈、下一世子辈、同世同支。

### 后台管理

路径示例：`/admin`。

功能：

- 人物增删改查：新增人物、编辑人物、软删除、恢复。
- 人物列表和高级搜索。
- 关系增删改查：父子、嗣子、出嗣、配偶、养子、无后。
- 地点增删改查：地址、经纬度、地点类型、地图校准。
- 人物地点记录增删改查：某人在某一年或某时间段的居住地/现住址。
- 查看导入异常。
- 上传新版本 Word 或文本后重新导入到草稿区。
- 发布/回滚导入批次。
- 操作日志：记录谁修改了什么，便于回溯。

CRUD 规则：

- 删除人物默认软删除，不直接物理删除，避免断开家谱树。
- 删除关系需要二次确认，并记录日志。
- 修改姓名、世代、父子关系时自动刷新树索引。
- 地点经纬度按城市中心点保存即可，也允许后台手动调整城市点位。
- 现代成员的现住址建议加权限控制，默认仅登录用户可见。

## 6. 导入流程

第一版导入采用“自动解析 + 人工校对”的方式。

步骤：

1. 将 `.doc` 转为 `.txt` 和 `.docx`，保存源文件备份。
2. 按行识别人物条目，规则匹配 `始祖：`、`八世9：`、`十五世8：` 等。
3. 抽取基础字段：世代、编号、姓名、字、号、享年、忌日、葬地、居住地。
4. 抽取子女列表：识别 `子：`、`子二：`、`子三：`、`嗣子：`、`养子：`。
5. 建立候选父子关系：父条目里的子女名匹配下一世人物。
6. 对重名、出嗣、同名不同支派生成 `import_issues`，后台人工确认。
7. 入库后生成树形索引，供首页快速加载。
8. 从条目中抽取居住地、迁徙地、葬地，先归并到城市级地点，写入 `places/person_locations` 的候选记录。
9. 对无法判断城市的地点进入后台人工确认。村庄、墓地原文保留在备注里，不要求精确经纬度。

## 7. API 规划

公开接口：

- `GET /api/tree?rootId=&depth=&branchId=` 获取家谱树。
- `GET /api/people/:id` 获取人物详情。
- `GET /api/search?q=` 搜索人物。
- `GET /api/branches` 获取支派列表。
- `GET /api/map/locations?generation=&branchId=&year=&type=` 获取城市级地图点。
- `GET /api/map/timeline-range` 获取年份滑块范围。
- `GET /api/places/:id/people?year=` 获取某地点相关人物。

管理接口：

- `POST /api/import` 上传/导入资料。
- `GET /api/import/issues` 查看导入问题。
- `POST /api/people` 新增人物。
- `PATCH /api/people/:id` 修改人物。
- `DELETE /api/people/:id` 软删除人物。
- `POST /api/relationships` 新增关系。
- `PATCH /api/relationships/:id` 修改关系。
- `DELETE /api/relationships/:id` 删除关系。
- `POST /api/places` 新增地点。
- `PATCH /api/places/:id` 修改地点。
- `DELETE /api/places/:id` 删除地点。
- `POST /api/person-locations` 新增人物地点记录。
- `PATCH /api/person-locations/:id` 修改人物地点记录。
- `DELETE /api/person-locations/:id` 删除人物地点记录。

## 8. 第一阶段开发里程碑

### M1：数据落地

- 初始化 Next.js + Prisma + PostgreSQL。
- 建库表。
- 写导入脚本，导入 450 条人物原文。
- 完成基础字段抽取和导入异常列表。
- 抽取地点候选记录，包括居住地、迁徙地、葬地、现居地。

### M2：首页家谱树

- 实现树 API。
- 首页用 React Flow 展示始祖到若干代。
- 支持展开/折叠、缩放、搜索定位。

### M3：地图与年份滑块

- 建立地点表和人物地点关系表。
- 接入地图 SDK。
- 展示每代人的居住地地图点。
- 底部年份滑块按公历年份过滤地图点。
- 支持未知年份地点开关和地点聚合。

### M4：人物详情

- 人物详情页。
- 展示原文和结构化字段。
- 显示父子、配偶、嗣出/嗣入关系。
- 显示地点时间线和地图小卡片。

### M5：后台 CRUD

- 人物增删改查。
- 关系增删改查。
- 地点增删改查。
- 人物地点记录增删改查。
- 导入异常处理。
- 操作日志。

### M6：美化与部署

- 适配手机和平板。
- 加入支派筛选和时间/地点搜索。
- 部署到云服务器或家庭 NAS。

## 9. 需要人工确认的点

- 是否只公开历史人物，现代成员是否需要登录后可见。
- 女儿是否只保留数量，还是逐步补为人物节点。
- 配偶是否建立独立人物节点。
- `出嗣/嗣子` 在树上优先按血缘显示，还是按承嗣显示。
- 是否需要保留家谱序、源流、祠墓说明等文章页面。
- 现代成员现住址是否需要登录后可见，是否对普通访客隐藏到城市级别。
- 地图使用高德、腾讯，还是开源 MapLibre。
- 古代年号是否需要人工换算成公历年份，还是先只展示原文。

## 10. 推荐第一版范围

第一版建议先做：

- 导入这份 Word 的全部人物条目。
- 首页树默认展示到第 8 世，后续节点点击展开，避免 450 人同时铺开太乱。
- 地图先按城市展示可解析的居住地、现住址、迁徙地、葬地。
- 年份滑块先支持已有公历年份和人工录入年份；古代年号先作为未知年份显示。
- 人物详情页完整展示原文和解析字段。
- 后台做人物、关系、地点、人物地点记录的增删改查。

这样能最快变成“能用的网站”，之后再慢慢补照片、现代成员、地图、文章、权限。
