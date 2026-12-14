# 输入词库来源

`pinyin.tsv` 包含来自 Android Pinyin IME 的简体拼音字词和频率，由 Rime 项目整理，按照 Apache License 2.0 发布。[Rime 袖珍简化字拼音 0c6861e](https://github.com/rime/rime-pinyin-simp/tree/0c6861ef7420ee780270ca6d993d18d4101049d0) · [授权全文](pinyin-LICENSE) · [作者](pinyin-AUTHORS)

`wubi86.tsv` 采用 Rime 五笔字型 86 版词库，按照上游的 GNU Lesser General Public License v3.0 发布。原始码表作者为 Wozy，陈星从极点五笔码表转换，Yu Yuwei 更新简码和词频，Gong Chen 转换为 Rime 词典。[Rime 五笔字型 152a0d3](https://github.com/rime/rime-wubi/tree/152a0d3f3efe40cae216d1e3b338242446848d07) · [LGPL 授权全文](wubi86-LICENSE) · [GPL 授权全文](wubi86-GPL-3.0) · [作者](wubi86-AUTHORS)

本项目从上游的 `pinyin_simp.dict.yaml` 和 `wubi86.dict.yaml` 提取词条、编码和词频，移除配置、注释和拆分码列。缺省词频设为零，小数词频取最近的整数。词条按连续编码、词频降序排列，拼音编码保留原始音节空格。两个 TSV 文件均为可直接编辑的 UTF-8 纯文本。
