const packageUrl = new URL("./platforms/typeshow-rime.zip", import.meta.url).href;
const styleUrl = new URL("./install.css", import.meta.url).href;

const enableSchemas = "在用户目录内将包中的 <code>default.custom.yaml.example</code> 另存为 <code>default.custom.yaml</code>。已有配置时，将示例中的方案条目加入现有的 <code>schema_list</code>。";
const desktopSelection = "部署完成后，在输入区按 <kbd>F4</kbd> 打开方案菜单，选择「竹序 · 拼音」或「竹序 · 五笔86」。";

const platforms = {
  mac: {
    label: "macOS",
    client: "鼠须管",
    source: "https://rime.im/download/#macos",
    steps: [
      ["添加鼠须管", "安装鼠须管后，在系统设置的「键盘」中将它添加为输入源。"],
      ["导入方案包", "下载并解压下方的 ZIP，将包内的 <code>typeshow_*.yaml</code> 文件复制到 <code>~/Library/Rime</code>。"],
      ["启用并部署", enableSchemas + " 切换到鼠须管，在菜单栏输入法菜单选择「重新部署」。" + desktopSelection],
    ],
    theme: "鼠须管的候选窗配色可通过方案包内的示例配置切换。",
  },
  windows: {
    label: "Windows",
    client: "小狼毫",
    source: "https://rime.im/download/#windows",
    steps: [
      ["安装小狼毫", "安装完成后，使用系统输入法菜单切换到小狼毫。"],
      ["导入方案包", "解压下方的 ZIP，将包内的 <code>typeshow_*.yaml</code> 文件复制到小狼毫的用户文件夹，默认在 <code>%APPDATA%\\Rime</code>。"],
      ["启用并部署", "在小狼毫的「输入法设定」里勾选竹序拼音和五笔。右击任务栏的小狼毫图标，选择「重新部署」。" + desktopSelection],
    ],
    theme: "小狼毫的候选窗配色可通过方案包内的示例配置切换。",
  },
  linux: {
    label: "Linux",
    client: "Rime",
    source: "https://rime.im/download/#linux",
    steps: [
      ["添加 Rime 输入法", "用系统包管理器安装与桌面输入框架对应的 <code>fcitx5-rime</code> 或 <code>ibus-rime</code>，再在输入法设置中添加 Rime。"],
      ["导入方案包", "解压下方的 ZIP，将 <code>typeshow_*.yaml</code> 复制到用户目录。Fcitx5 使用 <code>~/.local/share/fcitx5/rime</code>，IBus 使用 <code>~/.config/ibus/rime</code>。"],
      ["启用并部署", enableSchemas + " 在 Rime 的输入法菜单中选择「部署」。" + desktopSelection],
    ],
    theme: "候选窗外观跟随 Fcitx5 或 IBus 的桌面主题设置。",
  },
  android: {
    label: "Android",
    client: "同文输入法",
    source: "https://github.com/osfans/trime/releases/latest",
    steps: [
      ["安装同文输入法", "安装同文（Trime），选择「从外部存储同步」，新建并授权一个专用文件夹。按引导启用并切换到同文键盘。"],
      ["解压并复制 7 个文件", "下载下方 ZIP，解压后将 6 个 <code>typeshow_*.yaml</code> 和主题 <code>typeshow.trime.yaml</code> 直接放进该文件夹，不要多套一层目录。"],
      ["先部署，再启用方案", "在同文首页点「部署」。完成后进入「方案 → ＋」，勾选竹序拼音和五笔，返回等待部署完成。长按竹序键盘的「123」可切换方案。"],
    ],
    theme: "在「键盘样式 → 主题」选择「竹序」。回复时用回车左侧的 / 键。若当前布局直接输出斜线，可另启用「竹序 · 快速回复」，直接输入字母简码。",
    storage: "已用应用专属存储？从「配置 → 浏览应用数据文件夹」进入 rime 目录，将这 7 个文件复制进去，再部署。更新前请备份已有的同名文件。",
  },
  ios: {
    label: "iOS",
    client: "仓输入法",
    source: "https://ihsiao.com/apps/hamster/",
    steps: [
      ["添加仓输入法", "在 iPhone 或 iPad 上安装仓输入法。在「设置 → 通用 → 键盘 → 键盘 → 添加新键盘」中选择它。"],
      ["导入方案包", "将下方的 ZIP 保存到「文件」。打开仓的「输入方案设置」，点右上角「＋」和「导入方案」，选择这个 ZIP 文件。"],
      ["部署并切换键盘", "勾选竹序拼音和五笔，在「RIME」中重新部署，选用中文 26 键布局。在输入框内长按地球键切换到仓。"],
    ],
    theme: "若符号键直接输出斜线，可另启用「竹序 · 快速回复」，在该方案中键入字母代号。将仓的 Rime 目录中的 <code>hamster.custom.yaml.example</code> 去掉 <code>.example</code> 后缀，已有补丁时合并键盘配色项。重新部署后，在仓的键盘配色设置中为浅色和深色外观各选一款竹序配色。",
  },
};

function currentPlatform() {
  const agent = navigator.userAgent;
  if (/Android/i.test(agent)) return "android";
  if (/iPad|iPhone|iPod/i.test(agent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios";
  if (/Windows/i.test(agent)) return "windows";
  if (/Linux/i.test(agent)) return "linux";
  return "mac";
}

function selectPlatform(dialog, key) {
  const platform = platforms[key];
  const panel = dialog.querySelector('[role="tabpanel"]');
  panel.scrollTop = 0;
  for (const tab of dialog.querySelectorAll('[role="tab"]')) {
    const active = tab.dataset.platform === key;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
  }
  panel.setAttribute("aria-labelledby", `install-tab-${key}`);
  panel.innerHTML = `
    <ol class="ts-install-steps">${platform.steps.map(([title, detail]) =>
      `<li><strong>${title}</strong><p>${detail}</p></li>`).join("")}</ol>
    <details class="ts-install-options">
      <summary>快速回复与皮肤</summary>
      <p><span class="ts-reply-example"></span>${platform.theme}</p>
    </details>`;
  panel.querySelector(".ts-reply-example").textContent = dialog.dataset.example;
  if (platform.storage) {
    const note = document.createElement("p");
    note.textContent = platform.storage;
    panel.querySelector("details").append(note);
    panel.querySelector("summary").textContent = "快回、皮肤与其他存储方式";
  }
  const clientLink = dialog.querySelector(".ts-install-client");
  clientLink.href = platform.source;
  clientLink.textContent = key === "android" ? "下载同文 APK ↗" : `${platform.client}官网 ↗`;
}

function createDialog(example) {
  if (!Array.from(document.styleSheets).some(sheet => sheet.href === styleUrl)) {
    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = styleUrl;
    document.head.append(stylesheet);
  }

  const dialog = document.createElement("dialog");
  dialog.className = "ts-install";
  dialog.dataset.example = example ? "在拼音或五笔方案中输入 /" + example.code + " 可调用你的短语。" : "";
  dialog.setAttribute("aria-labelledby", "ts-install-title");
  dialog.innerHTML = `
    <header class="ts-install-head">
      <div>
        <h2 id="ts-install-title">安装系统输入法</h2>
        <p>将拼音、五笔和快速回复带到其他应用。</p>
      </div>
      <button type="button" class="ts-install-close" aria-label="关闭安装指南">×</button>
    </header>
    <div class="ts-install-tabs" role="tablist" aria-label="设备系统">
      ${Object.entries(platforms).map(([key, { label }]) =>
        `<button type="button" role="tab" id="install-tab-${key}" aria-controls="ts-install-panel" data-platform="${key}">${label}</button>`).join("")}
    </div>
    <div id="ts-install-panel" role="tabpanel" tabindex="0"></div>
    <p class="ts-package-state" role="status"></p>
    <footer class="ts-install-footer">
      <a class="ts-install-client" target="_blank" rel="noopener noreferrer"></a>
      <a class="ts-install-download" href="${packageUrl}" download="typeshow-rime.zip">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>
        <span>下载方案包</span>
      </a>
    </footer>`;

  dialog.querySelector(".ts-install-close").addEventListener("click", () => dialog.close());
  const tabs = Array.from(dialog.querySelectorAll('[role="tab"]'));
  for (const [index, tab] of tabs.entries()) {
    tab.addEventListener("click", () => selectPlatform(dialog, tab.dataset.platform));
    tab.addEventListener("keydown", event => {
      const positions = { ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 };
      if (!Object.hasOwn(positions, event.key)) return;
      event.preventDefault();
      const next = tabs[positions[event.key]];
      selectPlatform(dialog, next.dataset.platform);
      next.focus();
    });
  }
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  document.body.append(dialog);
  selectPlatform(dialog, currentPlatform());
  return dialog;
}

export async function openInstall(profile) {
  if (document.querySelector("dialog.ts-install[open]")) return;
  const dialog = createDialog(profile.replies[0]);
  const link = dialog.querySelector(".ts-install-download");
  const status = dialog.querySelector(".ts-package-state");
  link.removeAttribute("href");
  link.setAttribute("aria-disabled", "true");
  status.textContent = "正在整理当前皮肤与快回…";
  const controller = new AbortController();
  let blobUrl;
  dialog.addEventListener("close", () => {
    controller.abort();
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    dialog.remove();
  }, { once: true });
  dialog.showModal();
  dialog.querySelector('[aria-selected="true"]').focus();
  try {
    const { makeInstallPackage } = await import("./platforms/personalize.js");
    const file = await makeInstallPackage(profile, { signal: controller.signal });
    if (!dialog.open) return;
    blobUrl = URL.createObjectURL(file);
    link.href = blobUrl;
    status.textContent = "已打包「" + profile.skinName + "」配色和 " + profile.replies.length + " 条快回。";
  } catch {
    if (!dialog.open) return;
    dialog.dataset.example = "在拼音或五笔方案中输入 /sd 可调用预设短语。";
    dialog.querySelector(".ts-reply-example").textContent = dialog.dataset.example;
    link.href = packageUrl;
    link.querySelector("span").textContent = "下载通用方案包";
    status.textContent = "个性化打包未成功，可下载含默认短语和配色的通用方案包。";
  }
  link.removeAttribute("aria-disabled");
}
