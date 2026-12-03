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

## 新增语音

- 仅新增 `six`、`seven`、`eight`、`nine`、`ten` 及 `equals6`～`equals10`，原有语音包和音效不改。
- 使用 Edge TTS 的通用英文合成声音 `en-GB-LibbyNeural`，语速 `-5%`、音高 `+8Hz`；不是原节目演员声音，也没有模仿或克隆旧录音。
- 去除首尾长静音、结尾保留约 80 ms，输出 24 kHz、64 kbps MP3，随游戏离线加载。运行时没有 TTS 服务依赖。
- 新旧片段由同一 Web Audio 时钟排队；BGM 在语音期间降低音量。新增录音的音色与旧录音不同，后续若有统一的经确认语音，可替换新片段。
