# 6～10 素材记录

角色外形按 [Numberblocks 官方角色说明](https://www.blocksuniverse.tv/numberblocks/how-it-works) 核对。6 更换为同一角色的高清透明原素材，其他角色沿用原文件；10 保持第一版的一竖排形象。独立肢体分层、根部延长与眼睛遮罩在 `puppets-6-10.js` 中完成。

| 角色 | 素材来源 | 本次使用 |
| --- | --- | --- |
| 6 | [Twinkl 授权数字海报 PDF，第 7 页，学校公开托管](https://www.earlspencerprimary.org/attachments/download.asp?file=194&type=pdf) | v014 使用嵌入的 658×974 角色 RGB 图与 alpha 蒙版（xref 35/34），保留完整双脚；替换原 PNGAAA 的 350×441 截脚低清图。新图身体略倾斜、材质和角色设计不变；顶部数字沿用原素材 |
| 7 | [官方页面透明图](https://cdn.prod.website-files.com/5ebbbacd07f0f10257ac30d9/65a150000f6ed8ed07401ca4_7.webp) | 七色纵向角色 |
| 8 | [PNGAAA 页面](https://www.pngaaa.com/detail/2778544)，页面的原图下载接口 | 2×4 粉红色八肢角色 |
| 9 | [Comic Studio 角色素材](https://cdn.comic.studio/images/bbcnumberblocks/characters/671caca73b17d1fb062c773cb3ba62f2.png?filename=Untitled751_20230501115909.png) | 3×3 灰色角色 |
| 10 | [第一版官方透明图](https://cdn.prod.website-files.com/5ebbbacd07f0f10257ac30d9/65a14faa8edc278f4870c48b_10.webp) | v012 恢复第一版竖排原素材；五官、手套与脚保留 |

文件名包含 SHA-256 前 12 位，适配现有媒体资源的长期缓存规则。以上均为现有 Numberblocks 角色图片，并非本项目原创；PNGAAA 页面标记为非商业使用。

## 6～10 语音

- 用 1～5 已确认的英文配音参考和 Seed Audio 1.5 续录 `six`、`seven`、`eight`、`nine`、`ten` 及 `equals6`～`equals10`。
- 剪去长停顿并做音量归一化，输出带内容哈希的 24 kHz、56 kbps 单声道 MP3。所有片段随游戏提供。
- 语音、操作音效和背景音乐由同一 Web Audio 时钟调度。播报时背景音乐自动降低音量。
