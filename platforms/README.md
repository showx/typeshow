# 在系统键盘中使用竹序

下载 **typeshow-rime.zip**。这个离线方案包通过 Rime 客户端在应用内输入中文，包含简体拼音、五笔 86 和快速回复。

从网页「安装输入法」生成的方案包包含当前快速回复和所选皮肤。快回正文中的换行、制表符在系统词典中保存为空格。仓库提供的基础包附带下文列出的预设回复。

## 安装到设备

| 设备 | 操作 |
| --- | --- |
| macOS | 安装鼠须管，在系统键盘设置中添加「鼠须管」输入源。用访达「前往文件夹」进入 `~/Library/Rime`，解压方案包，把根目录中的 `typeshow_*.yaml` 复制到这里，按下文启用方案，再从输入法菜单选择「重新部署」。[鼠须管](https://rime.im/download/) |
| Windows | 安装小狼毫并切换到该键盘。从开始菜单「小狼毫」打开用户文件夹，默认是 `%APPDATA%\Rime`。解压并复制 `typeshow_*.yaml` 到这里，在「输入法设定」里勾选竹序拼音、五笔，再重新部署。也可以用下方配置启用。[小狼毫](https://rime.im/download/) |
| Linux | 使用发行版的软件包管理器安装 `fcitx5-rime` 或 `ibus-rime`，在对应输入框架中添加 Rime。解压并复制 `typeshow_*.yaml` 至用户目录，Fcitx5 默认是 `~/.local/share/fcitx5/rime`，IBus 默认是 `~/.config/ibus/rime`。启用方案后从输入法菜单重新部署。[Rime 用户目录](https://github.com/rime/home/wiki/UserData) |
| Android | 安装[同文 Trime](https://github.com/osfans/trime/releases/latest)，解压并复制 7 个文件，先部署，再启用方案。详见下方安卓步骤。 |
| iPhone / iPad | 安装「仓输入法」并在系统「设置 → 通用 → 键盘 → 键盘」中添加仓。在仓的「输入方案设置」点右上角 `+`，选择「导入方案」，直接选 ZIP。启用竹序的拼音和五笔，在「RIME」中重新部署，选择中文 26 键布局。打开文本框，长按地球键切换到仓。[仓输入法导入指南](https://ihsiao.com/apps/hamster/docs/guides/input_schema/) |

## Android 安装步骤

以下步骤在 Android 15 模拟器和[同文 3.3.13](https://github.com/osfans/trime/releases/tag/v3.3.13) 上验证过。系统键盘由同文提供，竹序 ZIP 提供方案、词库和配色。

1. 首次打开同文，选择「从外部存储同步」，新建专用文件夹并授权。按向导在系统设置中启用并选用同文。已有同文配置时，沿用原存储方式，先备份同名文件。
2. 解压 ZIP，将根目录中的 6 个 `typeshow_*.yaml` 文件（拼音、五笔、快回各一份方案和词典）以及 `typeshow.trime.yaml` 直接放进授权的文件夹。使用应用专属存储时，从「配置 → 浏览应用数据文件夹」进入 `rime` 目录，复制到这里。
3. 返回同文首页点「部署」，等文件导入完成。进入「方案 → ＋」，勾选「竹序 · 拼音」和「竹序 · 五笔86」，返回并等待自动部署。找不到方案时，检查文件是否放在了多余的子目录里。
4. 进入「键盘样式 → 主题」，选择「竹序」。在同文的测试输入框中长按键盘左下角的 `123` 切换方案，试打拼音 `nihao` 或五笔 `wqvb`，点「你好」上屏。使用回车左侧的 `/` 键输入快回简码。

## 手动启用方案

支持方案勾选的客户端可以直接选择「竹序 · 拼音」「竹序 · 五笔86」。手动配置时，将压缩包内的 `default.custom.yaml.example` 复制到 Rime 用户目录并命名为 `default.custom.yaml`。如果已有这个文件，把下面两项加进现有 `schema_list` 或 `schema_list/+` 列表，保留原有条目。

```yaml
patch:
  "schema_list/+":
    - schema: typeshow_pinyin
    - schema: typeshow_wubi86
```

重新部署完成后，用 `F4` 或 `Ctrl` + 反引号打开桌面端方案选单。手机可在客户端的方案列表中切换。[Rime 使用指南](https://github.com/rime/home/wiki/UserGuide)

## 输入和回复

| 方案 | 键入 | 选择候选 |
| --- | --- | --- |
| 竹序 · 拼音 | `nihao` 或 `ni'hao` | 你好 |
| 竹序 · 五笔86 | `wqvb` | 你好 |
| 两种方案（基础包示例） | `/sd` | 收到，我稍后处理。 |

桌面端按空格选首项或按数字选候选，手机点候选上屏。网页生成的包使用下载时保存的代号和正文。在任一方案中键入 `/` 加自己的代号即可选词。如果所有短语都已删除，下载包的快速回复列表也为空。基础包中的其他回复代号为 `xx`、`nh`、`lx`、`hy`、`zk`。部分手机布局的符号键直接上屏，遇到这种情况可在方案列表额外启用「竹序 · 快速回复」（`typeshow_replies`），切换到它后直接键入代号。

单独更新回复时，把网页导出的 `typeshow_replies.dict.yaml` 放进用户目录并重新部署。也可以编辑这个 UTF-8 文件，在 `...` 下每行填写「正文、制表符、小写英文代号」，然后更新文件头的 `version` 并部署。

## 更换皮肤

鼠须管使用 `squirrel.custom.yaml.example`，小狼毫使用 `weasel.custom.yaml.example`。复制对应样例至用户目录，去掉 `.example` 后缀。若已有同名配置，把样例里的对应项合入现有的 `patch`。网页生成的两份样例已选好下载时的皮肤。直接重新部署即可应用，日后想更换时再编辑 `style/color_scheme` 和 `style/color_scheme_dark`。

| 皮肤 | 配色名 |
| --- | --- |
| 青竹 | `typeshow_bamboo` |
| 暮山 | `typeshow_dusk` |
| 杏桃 | `typeshow_peach` |
| 墨夜 | `typeshow_ink` |

- **macOS / Windows** 的四款配色用于候选窗口。[鼠须管配置](https://github.com/rime/squirrel/blob/master/data/squirrel.yaml) · [小狼毫配置](https://github.com/rime/weasel/blob/master/output/data/weasel.yaml)
- **Android 同文** 网页生成的主题默认使用下载时的皮肤。若同文保留了手选的配色，可在配色列表底部选择四款竹序配色。键盘布局和按键行为继承自[同文 3.3.13 标准主题](https://github.com/osfans/trime/blob/v3.3.13/app/src/main/assets/shared/tongwenfeng.trime.yaml)。
- **iOS 仓输入法** 在仓的 `Rime` 目录中将 `hamster.custom.yaml.example` 改名为 `hamster.custom.yaml`。已有补丁时，合并其中的 `keyboard/…` 配置项。已有 `keyboard/colorSchemas/+` 时将四条配色追加到它的列表。重新部署后，在仓的键盘配色设置中开启配色，为浅色、深色外观各选择一款。网页生成的补丁为两种外观使用所选皮肤。基础包默认浅色用青竹、深色用墨夜。配色适用于仓的内置键盘。仓内已设置的界面选项优先，可直接在界面中更换。[仓的键盘配色](https://ihsiao.com/apps/hamster/docs/guides/keyboard_color/) · [仓的配置优先级](https://ihsiao.com/apps/hamster/docs/guides/settings/)
- **Linux** 在 Fcitx5 或 IBus 的外观设置中切换客户端支持的主题。

项目开发者可从仓库根目录运行 `python3 platforms/build.py` 重建 ZIP。方案包内 `licenses/` 目录保存词库来源、作者和许可证。
